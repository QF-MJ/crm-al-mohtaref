using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Seeders;

internal sealed class QuestionSheetSeeder
{
    private readonly AppDbContext _db;
    private readonly IOptionSetHashService _hashService;
    private readonly CancellationToken _ct;

    public QuestionSheetSeeder(AppDbContext db, IOptionSetHashService hashService, CancellationToken ct)
    {
        _db = db;
        _hashService = hashService;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var sheets = await _db.Set<Sheet>().AsNoTracking()
            .OrderBy(s => s.Name)
            .Select(s => new { s.Id, s.Name })
            .ToListAsync(_ct);

        var questions = await LoadQuestionsAsync();
        var configurations = await LoadConfigurationsAsync();
        var options = await OptionLookup.LoadAsync(_db, _ct);
        var optionSets = await LoadOptionSetsAsync();

        var existing = (await _db.Set<QuestionSheet>().ToListAsync(_ct))
            .ToDictionary(x => (x.SheetId, x.QuestionId));

        var created = 0;
        var filled = 0;
        var linkedSheets = 0;

        foreach (var sheet in sheets)
        {
            var form = QuestionSheetSeedRules.Forms.FirstOrDefault(f => f.Matches(sheet.Name));
            if (form == null)
                continue;

            linkedSheets++;

            foreach (var rule in form.Questions.DistinctBy(q => q.Text, StringComparer.OrdinalIgnoreCase))
            {
                if (!questions.TryGetValue(rule.Text, out var questionId))
                    throw new InvalidOperationException(
                        "Seed: QuestionSheet needs Question \"" + rule.Text + "\". Seed Question first.");

                if (!configurations.TryGetValue(rule.ConfigKey, out var configurationId))
                    throw new InvalidOperationException(
                        "Seed: QuestionSheet needs the QuestionConfiguration \"" + rule.ConfigKey +
                        "\". Seed QuestionConfiguration first.");

                Guid? optionSetId = null;
                if (rule.Options.Length > 0)
                {
                    var hash = _hashService.ComputeHash(OptionLookup.Ids(options, rule.Options.Select(o => o.Text)));

                    if (!optionSets.TryGetValue(hash, out var setId))
                        throw new InvalidOperationException(
                            "Seed: QuestionSheet needs the OptionSet of question \"" + rule.Text + "\". Seed OptionSet first.");

                    optionSetId = setId;
                }

                if (existing.TryGetValue((sheet.Id, questionId), out var link))
                {
                    var updated = false;

                    if (link.ConfigurationId == null)
                    {
                        link.ChangeConfiguration(configurationId);
                        updated = true;
                    }

                    if (link.OptionSetId == null && optionSetId != null)
                    {
                        link.ChangeOptionSet(optionSetId);
                        updated = true;
                    }

                    if (updated)
                        filled++;

                    continue;
                }

                link = new QuestionSheet(questionId, sheet.Id, configurationId, optionSetId);
                _db.Add(link);
                existing[(sheet.Id, questionId)] = link;
                created++;
            }
        }

        if (created > 0 || filled > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-question-sheet] QuestionSheet: " + created + " new rows, " + filled +
            " configurations/option sets filled in (" + linkedSheets + " matching sheets)");

        if (linkedSheets == 0)
            Console.WriteLine("[seed-question-sheet] no sheet matches a form yet (" +
                string.Join(", ", QuestionSheetSeedRules.Forms.Select(f => f.SheetName)) +
                "). Create the campaign sheets, then run this seeder again.");
    }

    private async Task<Dictionary<string, Guid>> LoadQuestionsAsync()
    {
        var rows = await _db.Set<Question>().AsNoTracking()
            .Select(q => new { q.Id, q.Text })
            .ToListAsync(_ct);

        var result = new Dictionary<string, Guid>(StringComparer.OrdinalIgnoreCase);
        foreach (var row in rows)
            result.TryAdd(row.Text, row.Id);

        return result;
    }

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

    private async Task<Dictionary<string, Guid>> LoadOptionSetsAsync()
    {
        var rows = await _db.Set<OptionSet>().AsNoTracking()
            .Select(s => new { s.Id, s.ContentHash })
            .ToListAsync(_ct);

        var result = new Dictionary<string, Guid>(StringComparer.OrdinalIgnoreCase);
        foreach (var row in rows)
            result.TryAdd(row.ContentHash, row.Id);

        return result;
    }
}
