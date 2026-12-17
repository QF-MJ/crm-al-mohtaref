namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Planning;

// The rows the task plan is built from (all created by AutoSeeder before the task seeders run).
internal sealed record TaskSource(
    List<SeedRow> Users,
    List<SeedRow> Students,
    List<SeedRow> Contacts,
    List<SeedRow> Campaigns,
    List<SeedRow> Departments,
    List<SeedRow> Permissions,
    List<SeedRow> Leads)
{
    public static async Task<TaskSource> LoadAsync(AppDbContext db, CancellationToken ct)
    {
        return new TaskSource(
            await SeedRows.LoadAsync(db, "User", ct),
            await SeedRows.LoadAsync(db, "Student", ct),
            await SeedRows.LoadAsync(db, "Contact", ct),
            await SeedRows.LoadAsync(db, "Campaign", ct),
            await SeedRows.LoadAsync(db, "Department", ct),
            await SeedRows.LoadAsync(db, "UserPermission", ct),
            await SeedRows.LoadAsync(db, "CampaignLead", ct));
    }
}
