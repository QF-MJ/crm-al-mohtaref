using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Seeders;

// OptionSet: needs Option (the hash is computed from the option ids). Creates only the set itself;
// its items are added by OptionSetItemSeeder. Additive: a set with the same ContentHash is kept.
internal sealed class OptionSetSeeder
{
    private readonly AppDbContext _db;
    private readonly IOptionSetHashService _hashService;
    private readonly CancellationToken _ct;

    public OptionSetSeeder(AppDbContext db, IOptionSetHashService hashService, CancellationToken ct)
    {
        _db = db;
        _hashService = hashService;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var options = await OptionLookup.LoadAsync(_db, _ct);

        var existing = (await _db.Set<OptionSet>().AsNoTracking().Select(s => s.ContentHash).ToListAsync(_ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var created = 0;
        foreach (var rule in OptionSetSeedRules.Sets)
        {
            var hash = _hashService.ComputeHash(OptionLookup.Ids(options, rule.OptionTexts));

            if (!existing.Add(hash))
                continue;

            _db.Add(new OptionSet(hash));
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-option-set] OptionSet: " + created + " new rows");
    }
}

// shared by the three seeders that need "option text -> option id"
internal static class OptionLookup
{
    public static async Task<Dictionary<string, Guid>> LoadAsync(AppDbContext db, CancellationToken ct)
    {
        var rows = await db.Set<Option>().AsNoTracking()
            .Select(o => new { o.Id, o.OptionText })
            .ToListAsync(ct);

        var result = new Dictionary<string, Guid>(StringComparer.OrdinalIgnoreCase);
        foreach (var row in rows)
            result.TryAdd(row.OptionText, row.Id);

        return result;
    }

    public static List<Guid> Ids(Dictionary<string, Guid> options, IEnumerable<string> texts)
    {
        var ids = new List<Guid>();
        foreach (var text in texts)
        {
            if (!options.TryGetValue(text, out var id))
                throw new InvalidOperationException("Seed: Option \"" + text + "\" does not exist. Seed Option first.");

            ids.Add(id);
        }

        return ids;
    }
}
