using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Seeders;

// Option: no parents (the tags of an option are seeded by OptionTagSeeder).
// Additive: an option that already exists (same OptionText) is kept.
internal sealed class OptionSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public OptionSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        // the import needs a tag on every option
        var untagged = OptionSeedRules.Options.Where(o => o.Tags.Length == 0).Select(o => o.Text).ToList();
        if (untagged.Count > 0)
            throw new InvalidOperationException("Seed: these options have no tag, add one in the rules: " + string.Join(", ", untagged));

        var existing = (await _db.Set<Option>().AsNoTracking().Select(o => o.OptionText).ToListAsync(_ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var created = 0;
        foreach (var rule in OptionSeedRules.Options)
        {
            if (!existing.Add(rule.Text))
                continue;

            _db.Add(new Option(rule.Text));
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-option] Option: " + created + " new rows");

        foreach (var text in OptionSeedRules.Conflicts)
            Console.WriteLine("[seed-option] note: \"" + text + "\" is used by questions with different tags, so it keeps their common tags (or a generic one)");
    }
}
