using System.Reflection;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Rules;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Planning;

// one table row as property name -> value (same shape AutoSeeder uses)
internal sealed class SeedRow : Dictionary<string, object?> { }

// Reads the rows of an entity by its CLR class name, so the task seeders need no reference to the Student / Contact /
// CampaignLead ... classes. Rows come back in the order AutoSeeder created them (row 0 first: the admin of User).
internal static class SeedRows
{
    public static async Task<List<SeedRow>> LoadAsync(AppDbContext db, string clrName, CancellationToken ct)
    {
        var type = db.Model.GetEntityTypes().FirstOrDefault(e => e.ClrType.Name == clrName)?.ClrType;
        if (type == null) return new List<SeedRow>();

        var method = typeof(SeedRows)
            .GetMethod(nameof(LoadTyped), BindingFlags.NonPublic | BindingFlags.Static)!
            .MakeGenericMethod(type);

        var rows = await (Task<List<SeedRow>>)method.Invoke(null, new object[] { db, ct })!;
        return Order(rows, clrName);
    }

    private static async Task<List<SeedRow>> LoadTyped<T>(AppDbContext db, CancellationToken ct) where T : class
    {
        var items = await db.Set<T>().IgnoreQueryFilters().ToListAsync(ct);
        var rows = new List<SeedRow>();
        foreach (var item in items)
        {
            var row = new SeedRow();
            foreach (var p in db.Entry(item).Properties)
                row[p.Metadata.Name] = p.CurrentValue;
            rows.Add(row);
        }

        db.ChangeTracker.Clear();
        return rows;
    }

    // AutoSeeder gives row i the Id StableGuid(entity, i): sort by i, anything else goes last (by Id)
    private static readonly Dictionary<string, Dictionary<Guid, int>> Indexes = new();

    private static Dictionary<Guid, int> IndexMap(string clrName)
    {
        if (Indexes.TryGetValue(clrName, out var cached)) return cached;

        var index = new Dictionary<Guid, int>();
        for (var i = 0; i < 5000; i++)
            index[TaskSeedRules.StableGuid(clrName, i)] = i;

        return Indexes[clrName] = index;
    }

    private static List<SeedRow> Order(List<SeedRow> rows, string clrName)
    {
        var index = IndexMap(clrName);

        return rows
            .OrderBy(r => r.GetValueOrDefault("Id") is Guid id && index.TryGetValue(id, out var n) ? n : int.MaxValue)
            .ThenBy(r => r.GetValueOrDefault("Id")?.ToString())
            .ToList();
    }

    public static int IndexOf(string clrName, Guid id)
    {
        return IndexMap(clrName).TryGetValue(id, out var n) ? n : int.MaxValue;
    }
}
