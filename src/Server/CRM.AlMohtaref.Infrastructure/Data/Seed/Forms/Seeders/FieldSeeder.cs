using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Seeders;

// Field: no parents. Additive: existing fields (same Name) are kept, only missing ones are inserted.
internal sealed class FieldSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public FieldSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var existing = (await _db.Set<Field>().AsNoTracking().Select(f => f.Name).ToListAsync(_ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var created = 0;
        foreach (var (name, rule) in FieldSeedRules.Fields)
        {
            if (!existing.Add(name))
                continue;

            _db.Add(new Field(name, rule.DisplayName));
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-field] Field: " + created + " new rows");
    }
}
