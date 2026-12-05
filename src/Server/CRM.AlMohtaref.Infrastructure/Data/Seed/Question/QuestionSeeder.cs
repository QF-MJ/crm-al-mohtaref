using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Entities.Questions;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// Seeds only the questions side: Field, QuestionConfiguration, Tag (missing ones), Option, OptionTag,
// OptionSet, OptionSetItem, Question, Sheet, QuestionSheet. All values come from QuestionSeedRules.
//
// Runs AFTER AutoSeeder (Sheet needs Campaign). AutoSeeder fills these tables with random rows,
// so the first run wipes them and writes the real data. Next runs are skipped (marker = first field).
internal sealed class QuestionSeeder
{
    private readonly AppDbContext _db;
    private readonly IOptionSetHashService _hashService;
    private readonly CancellationToken _ct;

    public QuestionSeeder(AppDbContext db, IOptionSetHashService hashService, CancellationToken ct)
    {
        _db = db;
        _hashService = hashService;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var marker = QuestionSeedRules.Fields.Keys.First();
        if (await _db.Set<Field>().AnyAsync(f => f.Name == marker, _ct))
        {
            Console.WriteLine("[seed-questions] already seeded, skipped");
            return;
        }

        await WipeAsync();

        var questionRules = QuestionSeedRules.Sheets.Values
            .SelectMany(s => s.Questions)
            .ToList();

        var tags = await SeedTagsAsync(questionRules);
        var fields = await SeedFieldsAsync();
        var configurations = await SeedConfigurationsAsync(questionRules, fields);
        var options = await SeedOptionsAsync(questionRules, tags);
        var questions = await SeedQuestionsAsync(questionRules, configurations);
        var optionSets = await SeedOptionSetsAsync(options);

        await SeedSheetsAsync(questions, options, optionSets);

        _db.ChangeTracker.Clear();
    }

    // children first
    private async Task WipeAsync()
    {
        await _db.Set<QuestionSheet>().ExecuteDeleteAsync(_ct);
        await _db.Set<OptionSetItem>().ExecuteDeleteAsync(_ct);
        await _db.Set<OptionSet>().ExecuteDeleteAsync(_ct);
        await _db.Set<OptionTag>().ExecuteDeleteAsync(_ct);
        await _db.Set<Option>().ExecuteDeleteAsync(_ct);
        await _db.Set<Question>().ExecuteDeleteAsync(_ct);
        await _db.Set<QuestionConfiguration>().ExecuteDeleteAsync(_ct);
        await _db.Set<Field>().ExecuteDeleteAsync(_ct);
        await _db.Set<Sheet>().ExecuteDeleteAsync(_ct);
        _db.ChangeTracker.Clear();
    }

    // ---------------------------------------------------------------- tags

    private async Task<Dictionary<string, Tag>> SeedTagsAsync(List<QuestionRule> questionRules)
    {
        var wanted = questionRules
            .SelectMany(q => q.Options)
            .SelectMany(o => o.Tags)
            .Distinct()
            .ToList();

        var existing = (await _db.Set<Tag>().ToListAsync(_ct))
            .GroupBy(t => t.Name)
            .ToDictionary(g => g.Key, g => g.First());

        var created = 0;
        foreach (var name in wanted.Where(n => !existing.ContainsKey(n)))
        {
            var tag = new Tag(name);
            _db.Add(tag);
            existing[name] = tag;
            created++;
        }

        await _db.SaveChangesAsync(_ct);
        Console.WriteLine("[seed-questions] Tag: " + created + " new rows");
        return existing;
    }

    // ---------------------------------------------------------------- fields

    private async Task<Dictionary<string, Field>> SeedFieldsAsync()
    {
        var result = new Dictionary<string, Field>();

        foreach (var (key, rule) in QuestionSeedRules.Fields)
        {
            var field = new Field(key, rule.DisplayName);
            _db.Add(field);
            result[key] = field;
        }

        await _db.SaveChangesAsync(_ct);
        Console.WriteLine("[seed-questions] Field: " + result.Count + " rows");
        return result;
    }

    // ---------------------------------------------------------------- configurations

    private static string ConfigKey(QuestionRule q)
    {
        return q.Type + "|" + q.Target + "|" + q.Field;
    }

    private async Task<Dictionary<string, QuestionConfiguration>> SeedConfigurationsAsync(
        List<QuestionRule> questionRules, Dictionary<string, Field> fields)
    {
        var result = new Dictionary<string, QuestionConfiguration>();

        foreach (var q in questionRules)
        {
            var key = ConfigKey(q);
            if (result.ContainsKey(key)) continue;

            Guid? fieldId = q.Field == null ? null : fields[q.Field].Id;
            var configuration = new QuestionConfiguration(q.Type, q.Target, fieldId);

            _db.Add(configuration);
            result[key] = configuration;
        }

        await _db.SaveChangesAsync(_ct);
        Console.WriteLine("[seed-questions] QuestionConfiguration: " + result.Count + " rows");
        return result;
    }

    // ---------------------------------------------------------------- options

    private async Task<Dictionary<string, Option>> SeedOptionsAsync(
        List<QuestionRule> questionRules, Dictionary<string, Tag> tags)
    {
        // an option is global (same text = same tags everywhere), so a clash is a mistake in the rules
        var rules = new Dictionary<string, OptionRule>(StringComparer.OrdinalIgnoreCase);

        foreach (var o in questionRules.SelectMany(q => q.Options))
        {
            if (rules.TryGetValue(o.Text, out var previous))
            {
                var same = previous.Tags.OrderBy(x => x).SequenceEqual(o.Tags.OrderBy(x => x));
                if (!same)
                    throw new InvalidOperationException("Seed: option \"" + o.Text + "\" is used with different tags. Give it a different text.");
                continue;
            }

            rules[o.Text] = o;
        }

        var result = new Dictionary<string, Option>(StringComparer.OrdinalIgnoreCase);

        foreach (var (text, rule) in rules)
        {
            var option = new Option(text);
            option.SyncTags(rule.Tags.Select(t => tags[t].Id));

            _db.Add(option);
            result[text] = option;
        }

        await _db.SaveChangesAsync(_ct);
        Console.WriteLine("[seed-questions] Option: " + result.Count + " rows");
        return result;
    }

    // ---------------------------------------------------------------- questions

    private async Task<Dictionary<(string Text, string Config), Question>> SeedQuestionsAsync(
        List<QuestionRule> questionRules, Dictionary<string, QuestionConfiguration> configurations)
    {
        var result = new Dictionary<(string, string), Question>();

        foreach (var q in questionRules)
        {
            var key = (q.Text, ConfigKey(q));
            if (result.ContainsKey(key)) continue;

            var question = new Question(q.Text, configurations[ConfigKey(q)].Id);
            _db.Add(question);
            result[key] = question;
        }

        await _db.SaveChangesAsync(_ct);
        Console.WriteLine("[seed-questions] Question: " + result.Count + " rows");
        return result;
    }

    // ---------------------------------------------------------------- option sets

    // same options (same hash) = same set, exactly like UpdateQuestionCommandHandler does
    private async Task<Dictionary<string, OptionSet>> SeedOptionSetsAsync(Dictionary<string, Option> options)
    {
        var result = new Dictionary<string, OptionSet>();

        foreach (var q in QuestionSeedRules.Sheets.Values.SelectMany(s => s.Questions))
        {
            if (q.Options.Length == 0) continue;

            var ids = OptionIds(q, options);
            var hash = _hashService.ComputeHash(ids);
            if (result.ContainsKey(hash)) continue;

            var set = OptionSet.Create(hash, ids);
            _db.Add(set);
            result[hash] = set;
        }

        await _db.SaveChangesAsync(_ct);
        Console.WriteLine("[seed-questions] OptionSet: " + result.Count + " rows");
        return result;
    }

    private static List<Guid> OptionIds(QuestionRule q, Dictionary<string, Option> options)
    {
        return q.Options.Select(o => options[o.Text].Id).ToList();
    }

    // ---------------------------------------------------------------- sheets

    private async Task SeedSheetsAsync(
        Dictionary<(string Text, string Config), Question> questions,
        Dictionary<string, Option> options,
        Dictionary<string, OptionSet> optionSets)
    {
        var campaigns = await _db.Set<Campaign>()
            .AsNoTracking()
            .Select(c => new { c.Id, c.Title, Track = c.Track.Name })
            .ToListAsync(_ct);

        var sheets = new List<(Sheet Sheet, SheetRule Rule)>();

        foreach (var campaign in campaigns)
        {
            if (!QuestionSeedRules.Sheets.TryGetValue(campaign.Track, out var rule)) continue;

            var sheet = new Sheet(rule.Name + " - " + campaign.Title, campaign.Id);
            _db.Add(sheet);
            sheets.Add((sheet, rule));
        }

        await _db.SaveChangesAsync(_ct);

        var links = 0;
        foreach (var (sheet, rule) in sheets)
        {
            foreach (var q in rule.Questions)
            {
                var question = questions[(q.Text, ConfigKey(q))];

                Guid? optionSetId = null;
                if (q.Options.Length > 0)
                    optionSetId = optionSets[_hashService.ComputeHash(OptionIds(q, options))].Id;

                _db.Add(new QuestionSheet(question.Id, sheet.Id, optionSetId));
                links++;
            }
        }

        await _db.SaveChangesAsync(_ct);
        Console.WriteLine("[seed-questions] Sheet: " + sheets.Count + " rows, QuestionSheet: " + links + " rows");
    }
}
