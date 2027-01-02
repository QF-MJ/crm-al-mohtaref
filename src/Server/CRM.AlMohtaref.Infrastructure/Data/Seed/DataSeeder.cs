using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Campaigns.Seeders;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Departments;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Seeders;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Issues;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Tags;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Seeders;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Tracks;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// By default only the constant lists and the admin user are seeded (SeedTargets.Essential).
// Fake data for development is opt-in: SEED_ENTITIES=All
//
// Every seeder is additive and safe to re-run: it inserts only what is missing and never deletes or updates rows.
// Choose what to seed with SeedTargets (parameter) or the SEED_ENTITIES environment variable.
public static class DataSeeder
{
    public const string TargetsVariable = "SEED_ENTITIES";

    public static Task SeedAsync(IServiceProvider services, CancellationToken ct = default)
    {
        return SeedAsync(services, ReadTargets(), ct);
    }

    public static async Task SeedAsync(IServiceProvider services, SeedTargets targets, CancellationToken ct = default)
    {
        var db = services.GetRequiredService<AppDbContext>();

        await db.Database.MigrateAsync(ct);

        var strategy = db.Database.CreateExecutionStrategy();

        await strategy.ExecuteAsync(async () =>
        {
            db.ChangeTracker.Clear();

            await using var tx = await db.Database.BeginTransactionAsync(ct);

            // order = foreign keys: parents first
            if (targets.HasFlag(SeedTargets.Department))
                await new DepartmentSeeder(db, ct).RunAsync();

            if (targets.HasFlag(SeedTargets.Tag))
                await new TagSeeder(db, ct).RunAsync();

            if (targets.HasFlag(SeedTargets.Track))
                await new TrackSeeder(db, ct).RunAsync();

            if (targets.HasFlag(SeedTargets.Platform))
                await new PlatformSeeder(db, ct).RunAsync();

            if (targets.HasFlag(SeedTargets.General))
                await new AutoSeeder(db, ct).RunAsync();                       // FAKE data

            // after AutoSeeder: it fills User only when the table is empty (and creates the admin itself)
            if (targets.HasFlag(SeedTargets.Admin))
                await new AdminSeeder(db, ct).RunAsync();                      // needs Department

            if (targets.HasFlag(SeedTargets.Campaign))
                await new CampaignSeeder(db, ct).RunAsync();                   // needs Track + admin User

            if (targets.HasFlag(SeedTargets.PlatformCampaign))
                await new PlatformCampaignSeeder(db, ct).RunAsync();           // needs Campaign + Platform

            if (targets.HasFlag(SeedTargets.Sheet))
                await new SheetSeeder(db, ct).RunAsync();                      // needs Campaign

            if (targets.HasFlag(SeedTargets.Field))
                await new FieldSeeder(db, ct).RunAsync();

            if (targets.HasFlag(SeedTargets.QuestionConfiguration))
                await new QuestionConfigurationSeeder(db, ct).RunAsync();      // needs Field

            if (targets.HasFlag(SeedTargets.Question))
                await new QuestionSeeder(db, ct).RunAsync();                   // needs QuestionConfiguration

            if (targets.HasFlag(SeedTargets.Option))
                await new OptionSeeder(db, ct).RunAsync();

            if (targets.HasFlag(SeedTargets.OptionTag))
                await new OptionTagSeeder(db, ct).RunAsync();                  // needs Option + Tag

            if (targets.HasFlag(SeedTargets.OptionSet))
                await new OptionSetSeeder(db, services.GetRequiredService<IOptionSetHashService>(), ct).RunAsync();       // needs Option

            if (targets.HasFlag(SeedTargets.OptionSetItem))
                await new OptionSetItemSeeder(db, services.GetRequiredService<IOptionSetHashService>(), ct).RunAsync();   // needs OptionSet + Option

            if (targets.HasFlag(SeedTargets.QuestionSheet))
                await new QuestionSheetSeeder(db, services.GetRequiredService<IOptionSetHashService>(), ct).RunAsync();   // needs Question + OptionSet + Sheet

            if (targets.HasFlag(SeedTargets.Task))
                await new TaskSeeder(db, ct).RunAsync();                       // needs users, permissions, students, campaigns, leads

            if (targets.HasFlag(SeedTargets.StudentTask))
                await new StudentTaskSeeder(db, ct).RunAsync();                // needs Task

            if (targets.HasFlag(SeedTargets.Issue))
                await new IssueSeeder(db, ct).RunAsync();                      // needs Task

            await tx.CommitAsync(ct);
        });
    }

    private static SeedTargets ReadTargets()
    {
        var raw = Environment.GetEnvironmentVariable(TargetsVariable);
        if (string.IsNullOrWhiteSpace(raw))
            return SeedTargets.Essential;

        if (!Enum.TryParse<SeedTargets>(raw, ignoreCase: true, out var targets))
            throw new ArgumentException(
                TargetsVariable + "=\"" + raw + "\" is not valid. Use names from SeedTargets separated by commas: " +
                string.Join(", ", Enum.GetNames<SeedTargets>()));

        return targets;
    }
}
