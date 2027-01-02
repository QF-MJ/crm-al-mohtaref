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
    // ---------------------------------------------------------------- fill

    private async Task<List<Row>> FillAsync(IEntityType et)
    {
        var rows = RowsFor(et);
        var pk = et.FindPrimaryKey()!;

        var fks = et.GetForeignKeys()
            .Where(k => !k.IsOwnership && k.PrincipalEntityType != et && _seedable.Contains(k.PrincipalEntityType))
            .ToList();

        var normal = new List<IForeignKey>();
        var placeholders = new List<IForeignKey>();

        foreach (var fk in fks)
        {
            if (_backEdges.Contains(fk))
            {
                if (fk.Properties.Count != 1)
                    throw new NotSupportedException("Seed: circular composite FK on " + et.ClrType.Name + " is not supported.");

                placeholders.Add(fk);
                continue;
            }

            if (_rows.TryGetValue(fk.PrincipalEntityType, out var parents) && parents.Count > 0)
            {
                normal.Add(fk);
                if (IsExclusive(fk) && !IsAudit(fk))
                    rows = Math.Min(rows, parents.Count - Used(fk.PrincipalEntityType).Count);
            }
            else if (fk.IsRequired)
            {
                Console.WriteLine("[seed] " + et.ClrType.Name + ": skipped (required parent " + fk.PrincipalEntityType.ClrType.Name + " has no rows)");
                return new List<Row>();
            }
        }

        // entity with a CHECK constraint and several optional FKs (ContactTag): one FK per row
        var optional = normal.Where(k => !k.IsRequired && !IsAudit(k)).ToList();
        var exclusive = optional.Count > 1 && await HasCheckOnAsync(et, optional);
        if (exclusive)
            Console.WriteLine("[seed] " + et.ClrType.Name + ": one of (" + string.Join(", ", optional.Select(o => o.Properties[0].Name)) + ") per row (CHECK constraint)");

        var table = Table(et);
        foreach (var fk in placeholders)
            await _db.Database.ExecuteSqlRawAsync("ALTER TABLE " + table + " NOCHECK CONSTRAINT [" + fk.GetConstraintName() + "]", _ct);

        var entries = new List<EntityEntry>();
        var newPending = new List<Pending>();
        var seen = new HashSet<string>();
        var fkProperties = et.GetForeignKeys().SelectMany(k => k.Properties).ToHashSet();

        // composite unique indexes (UserPermissions: UserId + RoleId + DepartmentId): never repeat a combination
        var uniqueIndexes = et.GetIndexes().Where(ix => ix.IsUnique && ix.Properties.Count > 1).ToList();
        var seenIndexes = uniqueIndexes.ToDictionary(ix => ix, _ => new HashSet<string>());

        for (var i = 0; i < rows; i++)
        {
            var values = new Dictionary<IProperty, object?>();
            var rowPlaceholders = new List<(IForeignKey Fk, object Value)>();
            var picked = new Dictionary<string, Row>(); // FK property name -> chosen parent row

            var account = et.ClrType.Name == "User"
                ? (i == 0 ? AdminSeedRules.Account : "user" + i.ToString("00"))
                : et.ClrType.Name.ToLowerInvariant() + (i + 1);

            foreach (var fk in normal)
            {
                if (exclusive && optional.Contains(fk) && optional[i % optional.Count] != fk) continue;

                // SeedRules.FirstRow: fixed parent (by its Name) for row 0, e.g. the admin permission
                Row? parent = null;
                if (i == 0 && SeedRules.FirstRow.TryGetValue(et.ClrType.Name + "." + fk.Properties[0].Name, out var wanted))
                    parent = _rows[fk.PrincipalEntityType].FirstOrDefault(r => r.TryGetValue("Name", out var nm) && nm as string == wanted);

                parent ??= Pick(fk, _rows[fk.PrincipalEntityType], i);
                picked[fk.Properties[0].Name] = parent;
                for (var j = 0; j < fk.Properties.Count; j++)
                    values[fk.Properties[j]] = parent[fk.PrincipalKey.Properties[j].Name];
            }

            // SeedRules.FirstRowOnly: only row 0 (the admin) may be "manager + administration".
            // Any other row with that combination keeps its role and takes another department.
            if (i > 0)
            {
                foreach (var rule in SeedRules.FirstRowOnly)
                {
                    if (rule.Entity != et.ClrType.Name) continue;
                    if (!picked.TryGetValue(rule.RoleFk, out var first) || !picked.TryGetValue(rule.DepartmentFk, out var second)) continue;
                    if (first.GetValueOrDefault("Name") as string != rule.RoleName || second.GetValueOrDefault("Name") as string != rule.DepartmentName) continue;

                    var fkB = normal.First(k => k.Properties[0].Name == rule.DepartmentFk);
                    var alternative = _rows[fkB.PrincipalEntityType]
                        .Where(r => r.GetValueOrDefault("Name") as string != rule.DepartmentName)
                        .ToList();
                    if (alternative.Count == 0) continue;

                    var replacement = alternative[i % alternative.Count];
                    for (var j = 0; j < fkB.Properties.Count; j++)
                        values[fkB.Properties[j]] = replacement[fkB.PrincipalKey.Properties[j].Name];
                }
            }

            foreach (var fk in placeholders)
            {
                var ph = Placeholder(fk.Properties[0], i);
                values[fk.Properties[0]] = ph;
                rowPlaceholders.Add((fk, ph));
            }

            foreach (var p in et.GetProperties())
            {
                if (values.ContainsKey(p) || p.IsShadowProperty()) continue;

                // an FK column that got no value (optional, or skipped on purpose) stays NULL:
                // it must never be filled with a random value
                if (fkProperties.Contains(p)) continue;

                var unique = et.GetIndexes().Any(ix => ix.IsUnique && ix.Properties.Count == 1 && ix.Properties[0] == p);

                if (p.IsPrimaryKey())
                {
                    if (p.ClrType == typeof(Guid)) values[p] = StableGuid(et.ClrType.Name, i);
                    else if (p.ValueGenerated == ValueGenerated.Never) values[p] = MakeValue(et, p, i, account, true);
                    continue;
                }

                if (p.ValueGenerated != ValueGenerated.Never) continue; // identity, computed, default in DB, rowversion

                var v = MakeValue(et, p, i, account, unique);
                if (v != null) values[p] = v;
            }

            if (et.ClrType.Name == "UserPermission" && !ApplyPermissionRules(et, values, i))
                continue;

            // join tables with a composite key: skip duplicates
            if (pk.Properties.Count > 1)
            {
                var key = string.Join("|", pk.Properties.Select(x => values.TryGetValue(x, out var kv) ? kv : null));
                if (!seen.Add(key)) continue;
            }

            var duplicate = false;
            foreach (var ix in uniqueIndexes)
            {
                if (!ix.Properties.All(values.ContainsKey)) continue;

                var ixKey = string.Join("|", ix.Properties.Select(x => values[x]));
                if (!seenIndexes[ix].Add(ixKey)) { duplicate = true; break; }
            }
            if (duplicate) continue;

            var entity = Create(et.ClrType);
            var entry = _db.Add(entity);

            foreach (var (p, v) in values)
                entry.Property(p.Name).CurrentValue = v;

            foreach (var (fk, ph) in rowPlaceholders)
                newPending.Add(new Pending(et, fk, entries.Count, ph));

            entries.Add(entry);
        }

        if (entries.Count == 0) return new List<Row>();

        await _db.SaveChangesAsync(_ct);

        var result = entries.Select(Snapshot).ToList();
        _pending.AddRange(newPending);
        return result;
    }
}
