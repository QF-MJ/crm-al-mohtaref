using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Common;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Departments;

// Additive: a Department with the same Name is kept, only missing ones are inserted.
internal sealed class DepartmentSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public DepartmentSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var existing = (await _db.Set<Department>().IgnoreQueryFilters().Select(x => x.Name).ToListAsync(_ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var created = 0;
        for (var i = 0; i < DepartmentSeedRules.Names.Length; i++)
        {
            var name = DepartmentSeedRules.Names[i];
            if (!existing.Add(name))
                continue;

            var entity = new Department(name);
            _db.Add(entity).Property(x => x.Id).CurrentValue = SeedIds.Create("Department", i);
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed] Department: " + created + " new rows");
    }
}
