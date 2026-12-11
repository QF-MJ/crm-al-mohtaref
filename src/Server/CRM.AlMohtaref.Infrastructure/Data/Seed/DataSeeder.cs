using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Targets;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// Fake data for development. AutoSeeder reads the EF model on every run (Hand-tuned values: SeedRules.cs).
// The eight question entities are NOT generated: each one has its own folder with <Entity>Seeder + <Entity>SeedRules.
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
            if (targets.HasFlag(SeedTargets.General))
                await new AutoSeeder(db, ct).RunAsync();                       // Tag, Campaign, ... (Campaign before QuestionSheet)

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

            await tx.CommitAsync(ct);
        });
    }

    private static SeedTargets ReadTargets()
    {
        var raw = Environment.GetEnvironmentVariable(TargetsVariable);
        if (string.IsNullOrWhiteSpace(raw))
            return SeedTargets.All;

        if (!Enum.TryParse<SeedTargets>(raw, ignoreCase: true, out var targets))
            throw new ArgumentException(
                TargetsVariable + "=\"" + raw + "\" is not valid. Use names from SeedTargets separated by commas: " +
                string.Join(", ", Enum.GetNames<SeedTargets>()));

        return targets;
    }
}
