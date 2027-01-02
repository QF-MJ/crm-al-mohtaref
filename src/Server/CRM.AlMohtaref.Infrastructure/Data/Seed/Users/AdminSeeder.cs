using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Infrastructure.Services.ExternalServices;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Common;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Users;

// The admin user and its permission (Manager of Administration). Needs Department. No other users.
// Additive: an existing admin keeps its password.
internal sealed class AdminSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public AdminSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var departmentId = await _db.Set<Department>()
            .Where(d => d.Name == AdminSeedRules.Department)
            .Select(d => (Guid?)d.Id)
            .FirstOrDefaultAsync(_ct)
            ?? throw new InvalidOperationException("Seed: the admin needs its department. Seed Department first.");

        var adminId = await _db.Set<User>().IgnoreQueryFilters()
            .Where(u => u.AccountName == AdminSeedRules.Account)
            .Select(u => (Guid?)u.Id)
            .FirstOrDefaultAsync(_ct);

        if (adminId == null)
        {
            var password = Environment.GetEnvironmentVariable(AdminSeedRules.PasswordVariable);
            if (string.IsNullOrWhiteSpace(password))
                throw new InvalidOperationException(
                    "Seed: set " + AdminSeedRules.PasswordVariable + " before the first run.");

            // User has a private constructor; values are set through EF
            var admin = (User)Activator.CreateInstance(typeof(User), nonPublic: true)!;
            var entry = _db.Add(admin);
            adminId = SeedIds.Create("User", 0);

            entry.Property(u => u.Id).CurrentValue = adminId.Value;
            entry.Property(u => u.AccountName).CurrentValue = AdminSeedRules.Account;
            entry.Property(u => u.FullName).CurrentValue = AdminSeedRules.FullName;
            entry.Property(u => u.Email).CurrentValue = AdminSeedRules.Email;
            entry.Property(u => u.PasswordHash).CurrentValue = new PasswordHasher().HashPassword(password);
            entry.Property(u => u.IsActive).CurrentValue = true;

            await _db.SaveChangesAsync(_ct);
            Console.WriteLine("[seed] admin user created");
        }

        var hasPermission = await _db.Set<UserPermission>()
            .AnyAsync(p => p.UserId == adminId.Value && p.DepartmentId == departmentId && p.Role == Role.Manager, _ct);

        if (!hasPermission)
        {
            _db.Add(new UserPermission(adminId.Value, departmentId, Role.Manager));
            await _db.SaveChangesAsync(_ct);
        }

        _db.ChangeTracker.Clear();
    }
}
