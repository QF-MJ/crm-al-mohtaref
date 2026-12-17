using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Domain.Entities.Tags;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Seeders;

// OptionTag: needs Option and Tag.
// Tag itself belongs to the general seeder (SeedRules.Lookups["Tag"]); only tag names that are still missing
// are created here, because an option cannot point to a tag that does not exist.
// Additive: an (option, tag) pair that already exists is kept.
internal sealed class OptionTagSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public OptionTagSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var tagIds = await EnsureTagsAsync();

        var optionIds = await OptionLookup.LoadAsync(_db, _ct);

        var existing = (await _db.Set<OptionTag>().AsNoTracking()
                .Select(x => new { x.OptionId, x.TagId })
                .ToListAsync(_ct))
            .Select(x => (x.OptionId, x.TagId))
            .ToHashSet();

        var created = 0;
        foreach (var pair in OptionTagSeedRules.Pairs)
        {
            if (!optionIds.TryGetValue(pair.OptionText, out var optionId))
                throw new InvalidOperationException(
                    "Seed: OptionTag needs Option \"" + pair.OptionText + "\". Seed Option first.");

            var tagId = tagIds[pair.TagName];

            if (!existing.Add((optionId, tagId)))
                continue;

            _db.Add(new OptionTag(optionId, tagId));
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-option-tag] OptionTag: " + created + " new rows");
    }

    private async Task<Dictionary<string, Guid>> EnsureTagsAsync()
    {
        var rows = await _db.Set<Tag>().AsNoTracking()
            .Select(t => new { t.Id, t.Name })
            .ToListAsync(_ct);

        var result = new Dictionary<string, Guid>(StringComparer.OrdinalIgnoreCase);
        foreach (var row in rows)
            result.TryAdd(row.Name, row.Id);

        var added = new List<Tag>();
        foreach (var name in OptionTagSeedRules.Tags)
        {
            if (result.ContainsKey(name))
                continue;

            var tag = new Tag(name);
            _db.Add(tag);
            added.Add(tag);
            result[name] = Guid.Empty;
        }

        if (added.Count > 0)
        {
            await _db.SaveChangesAsync(_ct);

            foreach (var tag in added)
                result[tag.Name] = tag.Id;

            _db.ChangeTracker.Clear();
        }

        Console.WriteLine("[seed-option-tag] Tag: " + added.Count + " missing tags created");
        return result;
    }
}
