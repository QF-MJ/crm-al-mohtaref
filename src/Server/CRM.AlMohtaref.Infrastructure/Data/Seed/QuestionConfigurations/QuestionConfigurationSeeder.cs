using CRM.AlMohtaref.Domain.Entities.Questions;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// QuestionConfiguration: needs Field (only for configurations that point to a field).
// Additive: a configuration that already exists (same Type + Target + Field) is kept.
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

        var existing = await _db.Set<QuestionConfiguration>().AsNoTracking()
            .Select(c => new { c.Type, c.Target, c.FieldId })
            .ToListAsync(_ct);

        var keys = existing.Select(c => (c.Type, c.Target, c.FieldId)).ToHashSet();
        var usedFields = existing.Where(c => c.FieldId != null).Select(c => c.FieldId!.Value).ToHashSet();

        var created = 0;
        foreach (var rule in QuestionConfigurationSeedRules.Configurations)
        {
            Guid? fieldId = null;

            if (rule.Field != null)
            {
                if (!fields.TryGetValue(rule.Field, out var id))
                    throw new InvalidOperationException(
                        "Seed: QuestionConfiguration needs Field \"" + rule.Field + "\". Seed Field first.");

                // Field <-> QuestionConfiguration is one-to-one
                if (usedFields.Contains(id))
                    continue;

                fieldId = id;
            }

            if (!keys.Add((rule.Type, rule.Target, fieldId)))
                continue;

            _db.Add(new QuestionConfiguration(rule.Type, rule.Target, fieldId));

            if (fieldId != null)
                usedFields.Add(fieldId.Value);

            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-question-configuration] QuestionConfiguration: " + created + " new rows");
    }
}
