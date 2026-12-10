using CRM.AlMohtaref.Domain.Entities.Questions;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// Question: needs QuestionConfiguration. Additive: a question that already exists (same Text) is kept as it is.
internal sealed class QuestionSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public QuestionSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        // the same Text in two forms must mean the same configuration: Question.Text is unique
        foreach (var group in QuestionSeedRules.All.GroupBy(q => q.Text, StringComparer.OrdinalIgnoreCase))
        {
            if (group.Select(q => q.ConfigKey).Distinct().Count() > 1)
                throw new InvalidOperationException(
                    "Seed: question \"" + group.Key + "\" is used with different configurations. Give it a different text.");
        }

        var configurations = await LoadConfigurationsAsync();

        var existing = (await _db.Set<Question>().AsNoTracking().Select(q => q.Text).ToListAsync(_ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var created = 0;
        foreach (var rule in QuestionSeedRules.All.DistinctBy(q => q.Text, StringComparer.OrdinalIgnoreCase))
        {
            if (!existing.Add(rule.Text))
                continue;

            if (!configurations.TryGetValue(rule.ConfigKey, out var configurationId))
                throw new InvalidOperationException(
                    "Seed: question \"" + rule.Text + "\" needs the QuestionConfiguration \"" + rule.ConfigKey +
                    "\". Seed QuestionConfiguration first.");

            _db.Add(new Question(rule.Text, configurationId));
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-question] Question: " + created + " new rows");
    }

    // key (Type|Target|Field name) -> configuration id
    private async Task<Dictionary<string, Guid>> LoadConfigurationsAsync()
    {
        var rows = await _db.Set<QuestionConfiguration>().AsNoTracking()
            .OrderBy(c => c.Id)
            .Select(c => new { c.Id, c.Type, c.Target, FieldName = c.Field != null ? c.Field.Name : null })
            .ToListAsync(_ct);

        var result = new Dictionary<string, Guid>();
        foreach (var row in rows)
        {
            var key = QuestionConfigurationSeedRules.Key(row.Type, row.Target, row.FieldName);
            result.TryAdd(key, row.Id);
        }

        return result;
    }
}
