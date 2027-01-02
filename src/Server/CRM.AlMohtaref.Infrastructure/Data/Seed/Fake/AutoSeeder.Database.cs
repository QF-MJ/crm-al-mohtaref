using System.Reflection;
using System.Runtime.CompilerServices;
using Bogus;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Infrastructure.Services.ExternalServices;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;

using CRM.AlMohtaref.Infrastructure.Data.Seed.Users;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

internal sealed partial class AutoSeeder
{
    // ---------------------------------------------------------------- load existing

    private async Task<List<Row>> LoadAsync(IEntityType et)
    {
        var method = typeof(AutoSeeder)
            .GetMethod(nameof(LoadTyped), BindingFlags.NonPublic | BindingFlags.Instance)!
            .MakeGenericMethod(et.ClrType);

        return await (Task<List<Row>>)method.Invoke(this, null)!;
    }

    private async Task<List<Row>> LoadTyped<T>() where T : class
    {
        var items = await _db.Set<T>().IgnoreQueryFilters().ToListAsync(_ct);
        var rows = items.Select(e => Snapshot(_db.Entry(e))).ToList();
        _db.ChangeTracker.Clear();

        // constant lists: same order as the rules, whatever order the database returns
        if (SeedRules.Lookups.TryGetValue(typeof(T).Name, out var names))
            rows = rows.OrderBy(r => (uint)Array.IndexOf(names, r.GetValueOrDefault("Name") as string)).ToList();

        return rows;
    }

    private static Row Snapshot(EntityEntry entry)
    {
        var row = new Row();
        foreach (var p in entry.Properties)
            row[p.Metadata.Name] = p.CurrentValue;
        return row;
    }

    // True when a CHECK constraint of the table mentions two or more of the optional FK columns
    // (e.g. "exactly one of StudentId / ContactId"). Read from the real database (sys.check_constraints),
    // because a constraint added with raw SQL in a migration is not part of the EF model.
    private async Task<bool> HasCheckOnAsync(IEntityType et, List<IForeignKey> optional)
    {
        if (et.GetCheckConstraints().Any()) return true;

        var id = StoreObjectIdentifier.Table(et.GetTableName()!, et.GetSchema());
        var columns = optional.Select(fk => fk.Properties[0].GetColumnName(id)).ToList();

        var definitions = await _db.Database
            .SqlQueryRaw<string>("SELECT [definition] AS [Value] FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID({0})", Table(et))
            .ToListAsync(_ct);

        return definitions.Any(d => columns.Count(c => d.Contains("[" + c + "]", StringComparison.OrdinalIgnoreCase)) > 1);
    }

    // replace every placeholder by a real parent as soon as the parent table has rows
    private async Task FixupAsync(IEntityType principal)
    {
        if (!_rows.TryGetValue(principal, out var parents) || parents.Count == 0) return;

        foreach (var group in _pending.Where(x => x.Fk.PrincipalEntityType == principal).GroupBy(x => x.Fk).ToList())
        {
            var fk = group.Key;
            var dependent = group.First().Dependent;
            var prop = fk.Properties[0];
            var table = Table(dependent);
            var column = prop.GetColumnName(StoreObjectIdentifier.Table(dependent.GetTableName()!, dependent.GetSchema()));

            foreach (var item in group)
            {
                var parent = Pick(fk, parents);
                var value = parent[fk.PrincipalKey.Properties[0].Name]!;

                await _db.Database.ExecuteSqlRawAsync(
                    "UPDATE " + table + " SET [" + column + "] = {0} WHERE [" + column + "] = {1}",
                    new object[] { value, item.Placeholder }, _ct);

                _rows[dependent][item.RowIndex][prop.Name] = value;
            }

            await _db.Database.ExecuteSqlRawAsync(
                "ALTER TABLE " + table + " WITH CHECK CHECK CONSTRAINT [" + fk.GetConstraintName() + "]", _ct);

            _pending.RemoveAll(x => x.Fk == fk);
        }
    }

    private static string Table(IEntityType et)
    {
        return "[" + (et.GetSchema() ?? "dbo") + "].[" + et.GetTableName() + "]";
    }

    private static object Create(Type type)
    {
        try
        {
            return Activator.CreateInstance(type, nonPublic: true)!;
        }
        catch (Exception)
        {
            return RuntimeHelpers.GetUninitializedObject(type);
        }
    }

    private static readonly DateTime RefDate = new(2026, 1, 1, 12, 0, 0, DateTimeKind.Utc);

    // The same entity + row index always gives the same Guid, so after the database is deleted and
    // re-seeded the admin keeps the SAME Id (the frontend token / stored ids stay valid).
    private static Guid StableGuid(string key, int i)
    {
        var bytes = System.Security.Cryptography.MD5.HashData(System.Text.Encoding.UTF8.GetBytes(key + ":" + i));
        return new Guid(bytes);
    }

    private static object Placeholder(IProperty p, int i)
    {
        var t = Nullable.GetUnderlyingType(p.ClrType) ?? p.ClrType;

        if (t == typeof(Guid)) return Guid.NewGuid();
        if (t == typeof(int)) return -(i + 1);
        if (t == typeof(long)) return (long)-(i + 1);
        if (t == typeof(string)) return "__pending_" + i;

        throw new NotSupportedException("Seed: circular FK of type " + t.Name + " is not supported.");
    }
}
