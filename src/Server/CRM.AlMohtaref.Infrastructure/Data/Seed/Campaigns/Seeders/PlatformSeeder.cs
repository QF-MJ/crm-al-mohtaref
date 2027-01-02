using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Campaigns.Rules;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Campaigns.Seeders;

// Platform: no parents. Additive: never removes or relinks anything (safe on a live database).
internal sealed class PlatformSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public PlatformSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var existing = (await _db.Set<Platform>().AsNoTracking().Select(p => p.Name).ToListAsync(_ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var created = 0;
        foreach (var name in PlatformSeedRules.Platforms)
        {
            if (!existing.Add(name))
                continue;

            _db.Add(new Platform(name));
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();

        Console.WriteLine("[seed-platform] Platform: " + created + " new rows");
    }
}
