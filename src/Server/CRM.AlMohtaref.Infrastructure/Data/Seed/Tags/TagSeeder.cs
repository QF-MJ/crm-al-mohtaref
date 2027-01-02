using CRM.AlMohtaref.Domain.Entities.Tags;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Common;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Tags;

// Additive: a Tag with the same Name is kept, only missing ones are inserted.
internal sealed class TagSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public TagSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var existing = (await _db.Set<Tag>().IgnoreQueryFilters().Select(x => x.Name).ToListAsync(_ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var created = 0;
        for (var i = 0; i < TagSeedRules.Names.Length; i++)
        {
            var name = TagSeedRules.Names[i];
            if (!existing.Add(name))
                continue;

            var entity = new Tag(name);
            _db.Add(entity).Property(x => x.Id).CurrentValue = SeedIds.Create("Tag", i);
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed] Tag: " + created + " new rows");
    }
}
