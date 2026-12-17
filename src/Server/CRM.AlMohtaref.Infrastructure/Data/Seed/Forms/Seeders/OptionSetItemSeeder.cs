using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Seeders;

// OptionSetItem: needs OptionSet and Option. The set is found by its content hash.
// Additive: an item that already exists (same set + option) is kept.
internal sealed class OptionSetItemSeeder
{
    private readonly AppDbContext _db;
    private readonly IOptionSetHashService _hashService;
    private readonly CancellationToken _ct;

    public OptionSetItemSeeder(AppDbContext db, IOptionSetHashService hashService, CancellationToken ct)
    {
        _db = db;
        _hashService = hashService;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var options = await OptionLookup.LoadAsync(_db, _ct);

        var sets = new Dictionary<string, Guid>(StringComparer.OrdinalIgnoreCase);
        var setRows = await _db.Set<OptionSet>().AsNoTracking()
            .Select(s => new { s.Id, s.ContentHash })
            .ToListAsync(_ct);
        foreach (var row in setRows)
            sets.TryAdd(row.ContentHash, row.Id);

        var existing = (await _db.Set<OptionSetItem>().AsNoTracking()
                .Select(i => new { i.OptionSetId, i.OptionId })
                .ToListAsync(_ct))
            .Select(i => (i.OptionSetId, i.OptionId))
            .ToHashSet();

        var created = 0;
        foreach (var group in OptionSetItemSeedRules.Items.GroupBy(i => i.Set))
        {
            var hash = _hashService.ComputeHash(OptionLookup.Ids(options, group.Key.OptionTexts));

            if (!sets.TryGetValue(hash, out var setId))
                throw new InvalidOperationException("Seed: OptionSetItem needs the OptionSet of [" +
                    string.Join(", ", group.Key.OptionTexts) + "]. Seed OptionSet first.");

            foreach (var item in group)
            {
                var optionId = options[item.OptionText];

                if (!existing.Add((setId, optionId)))
                    continue;

                _db.Add(new OptionSetItem(setId, optionId));
                created++;
            }
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-option-set-item] OptionSetItem: " + created + " new rows");
    }
}
