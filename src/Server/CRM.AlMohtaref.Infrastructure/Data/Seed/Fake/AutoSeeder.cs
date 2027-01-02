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

// Seeds every empty table by reading db.Model (tables, columns, FKs, unique indexes, enums, max lengths).
// Add / rename / remove a property or an entity and the next run adapts by itself.
//
// - parents are seeded before children (required FKs)
// - circular required FKs (Person <-> User): the back edge gets a placeholder, the FK check of that one
//   constraint is switched off while inserting, then every placeholder is replaced by a real parent and the
//   constraint is checked again. Everything runs inside the transaction of DataSeeder.
// - Guid keys are generated here, so every key is known before SaveChanges
// - one-to-one FKs (unique) never share a parent: Person rows are used once by User / Contact / Student
// - FK named CreatedBy* / UpdatedBy* / ModifiedBy* always points to the first row of the parent (the admin)
// - any property whose name contains "password" gets the hash of SeedRules.PlainPassword
// - an entity with a CHECK constraint and 2+ optional FKs gets only ONE of them per row (like ContactTag)
// - SeedRules.FirstRowOnly: a combination (admin = manager + administration) that only row 0 may have
// - UserPermission: row 0 = admin (manager + administration). For the other users, the first user found in each
//   department (except administration) is a Manager of it, everybody else is an Employee. The first users also get
//   a second permission (Employee) in the next department; a manager skips it.
// - Task / StudentTask / Issue are NOT generated here: they have their own folders (Tasks, StudentTasks, Issues)
//   with <Entity>Seeder + <Entity>SeedRules, run by DataSeeder after this seeder
internal sealed partial class AutoSeeder
{
    private sealed class Row : Dictionary<string, object?> { }

    private sealed record Pending(IEntityType Dependent, IForeignKey Fk, int RowIndex, object Placeholder);

    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;
    private readonly Faker _f = new("ar") { Random = new Randomizer(12345) }; // fixed seed: same data every run
    private readonly string _passwordHash = new PasswordHasher().HashPassword(SeedRules.PlainPassword);

    private readonly List<IEntityType> _seedable;
    private readonly HashSet<IForeignKey> _backEdges = new();
    private readonly Dictionary<IEntityType, List<Row>> _rows = new();
    private readonly Dictionary<IEntityType, HashSet<int>> _used = new();
    private readonly Dictionary<IEntityType, int> _rowCache = new();
    private readonly List<Pending> _pending = new();

    // UserPermission bookkeeping: departments that already have a manager, and the users who are managers
    private readonly HashSet<Guid> _managedDepartments = new();
    private readonly HashSet<Guid> _managerUsers = new();

    public AutoSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
        // db.Model is the read-optimized runtime model (EF Core 9+): it lacks relational metadata such as
        // constraint names and check constraints. The design-time model has everything.
        var model = db.GetService<IDesignTimeModel>().Model;
        _seedable = model.GetEntityTypes().Where(IsSeedable).ToList();
    }

    public async Task RunAsync()
    {
        foreach (var et in Sort(_seedable))
        {
            var existing = await LoadAsync(et);
            if (existing.Count > 0)
            {
                _rows[et] = existing;
                await FixupAsync(et);
                continue;
            }

            var created = await FillAsync(et);
            _rows[et] = created;
            _db.ChangeTracker.Clear();

            Console.WriteLine("[seed] " + et.ClrType.Name + ": " + created.Count + " rows");
            await FixupAsync(et);
        }

        if (_pending.Count > 0)
        {
            var names = string.Join(", ", _pending.Select(p => p.Dependent.ClrType.Name + "." + p.Fk.Properties[0].Name).Distinct());
            throw new InvalidOperationException("Seed: circular foreign keys could not be resolved: " + names);
        }
    }

    // ---------------------------------------------------------------- helpers
    // (Task / StudentTask / Issue: see the Tasks, StudentTasks and Issues folders)

    private List<Row> RowsOf(string clrName)
    {
        return _rows.FirstOrDefault(kv => kv.Key.ClrType.Name == clrName).Value ?? new List<Row>();
    }
}
