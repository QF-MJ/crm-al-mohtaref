using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Questions;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// QuestionSheet: needs Question, OptionSet (for choice questions) and Sheet.
// Sheet is not created here: the questions are linked to the sheets that already exist and match a form
// (QuestionSheetSeedRules.Forms). Run it again after a sheet has been created and it links that sheet too.
// Additive: a (sheet, question) link that already exists is kept as it is.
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
        var options = await OptionLookup.LoadAsync(_db, _ct);
        var optionSets = await LoadOptionSetsAsync();

        var existing = (await _db.Set<QuestionSheet>().AsNoTracking()
                .Select(x => new { x.SheetId, x.QuestionId })
                .ToListAsync(_ct))
            .Select(x => (x.SheetId, x.QuestionId))
            .ToHashSet();

        var created = 0;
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

                Guid? optionSetId = null;
                if (rule.Options.Length > 0)
                {
                    var hash = _hashService.ComputeHash(OptionLookup.Ids(options, rule.Options.Select(o => o.Text)));

                    if (!optionSets.TryGetValue(hash, out var setId))
                        throw new InvalidOperationException(
                            "Seed: QuestionSheet needs the OptionSet of question \"" + rule.Text + "\". Seed OptionSet first.");

                    optionSetId = setId;
                }

                if (!existing.Add((sheet.Id, questionId)))
                    continue;

                _db.Add(new QuestionSheet(questionId, sheet.Id, optionSetId));
                created++;
            }
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-question-sheet] QuestionSheet: " + created + " new rows (" + linkedSheets + " matching sheets)");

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
