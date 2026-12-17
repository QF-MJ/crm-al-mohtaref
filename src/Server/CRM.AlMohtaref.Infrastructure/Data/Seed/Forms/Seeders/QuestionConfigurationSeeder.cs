using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Seeders;

// QuestionConfiguration: needs Field (only for configurations that point to a field).
// Additive: a configuration that already exists (same Type + Target + Field) is kept.
// The only change to an existing row: a configuration tied to a field takes the Target of its rule
// (the Platform configuration that was seeded with Target = null becomes None).
// Skip gets Target = null.
internal sealed class QuestionConfigurationSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public QuestionConfigurationSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var fields = await _db.Set<Field>().AsNoTracking()
            .ToDictionaryAsync(f => f.Name, f => f.Id, StringComparer.OrdinalIgnoreCase, _ct);

        // tracked on purpose: the Target of a field configuration may be corrected below
        var existing = await _db.Set<QuestionConfiguration>().ToListAsync(_ct);

        var keys = existing.Select(c => (c.Type, c.Target, c.FieldId)).ToHashSet();
        var byField = existing.Where(c => c.FieldId != null).ToDictionary(c => c.FieldId!.Value);

        var created = 0;
        var corrected = 0;
        foreach (var rule in QuestionConfigurationSeedRules.Configurations)
        {
            Guid? fieldId = null;

            if (rule.Field != null)
            {
                if (!fields.TryGetValue(rule.Field, out var id))
                    throw new InvalidOperationException(
                        "Seed: QuestionConfiguration needs Field \"" + rule.Field + "\". Seed Field first.");

                // Field <-> QuestionConfiguration is one-to-one
                if (byField.TryGetValue(id, out var current))
                {
                    if (current.Target != rule.Target)
                    {
                        _db.Entry(current).Property(c => c.Target).CurrentValue = rule.Target;
                        corrected++;
                    }

                    continue;
                }

                fieldId = id;
            }

            if (!keys.Add((rule.Type, rule.Target, fieldId)))
                continue;

            var configuration = new QuestionConfiguration(rule.Type, rule.Target, fieldId);
            _db.Add(configuration);

            if (fieldId != null)
                byField[fieldId.Value] = configuration;

            created++;
        }

        if (created > 0 || corrected > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-question-configuration] QuestionConfiguration: " + created + " new rows, " + corrected + " targets corrected");
    }
}
