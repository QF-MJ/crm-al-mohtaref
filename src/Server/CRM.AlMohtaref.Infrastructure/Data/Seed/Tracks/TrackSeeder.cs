using CRM.AlMohtaref.Domain.Entities.Students;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Common;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Tracks;

// Additive: a Track with the same Name is kept, only missing ones are inserted.
internal sealed class TrackSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public TrackSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var existing = (await _db.Set<Track>().IgnoreQueryFilters().Select(x => x.Name).ToListAsync(_ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var created = 0;
        for (var i = 0; i < TrackSeedRules.Names.Length; i++)
        {
            var name = TrackSeedRules.Names[i];
            if (!existing.Add(name))
                continue;

            var entity = new Track(name);
            _db.Add(entity).Property(x => x.Id).CurrentValue = SeedIds.Create("Track", i);
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed] Track: " + created + " new rows");
    }
}
