using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Seeders;

// Sheet: needs Campaign. Additive: a sheet with the same name in the same campaign is kept.
internal sealed class SheetSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public SheetSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var campaigns = new Dictionary<string, Guid>(StringComparer.OrdinalIgnoreCase);
        foreach (var row in await _db.Set<Campaign>().AsNoTracking().Select(c => new { c.Id, c.Title }).ToListAsync(_ct))
            campaigns.TryAdd(row.Title, row.Id);

        var existing = (await _db.Set<Sheet>().AsNoTracking()
                .Select(s => new { s.CampaignId, s.Name })
                .ToListAsync(_ct))
            .Select(s => (s.CampaignId, s.Name.ToLowerInvariant()))
            .ToHashSet();

        var created = 0;
        foreach (var rule in SheetSeedRules.Sheets)
        {
            if (!campaigns.TryGetValue(rule.CampaignTitle, out var campaignId))
                throw new InvalidOperationException(
                    "Seed: Sheet needs Campaign \"" + rule.CampaignTitle + "\". Seed Campaign first.");

            if (!existing.Add((campaignId, rule.SheetName.ToLowerInvariant())))
                continue;

            _db.Add(new Sheet(rule.SheetName, campaignId));
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-sheet] Sheet: " + created + " new rows");
    }
}
