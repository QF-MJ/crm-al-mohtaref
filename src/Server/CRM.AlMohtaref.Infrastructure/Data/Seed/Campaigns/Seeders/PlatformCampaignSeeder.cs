using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Campaigns.Rules;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Campaigns.Seeders;

// PlatformCampaign: needs Campaign and Platform. Additive: an existing (platform, campaign) pair is kept.
internal sealed class PlatformCampaignSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public PlatformCampaignSeeder(AppDbContext db, CancellationToken ct)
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

        var platforms = new Dictionary<string, Guid>(StringComparer.OrdinalIgnoreCase);
        foreach (var row in await _db.Set<Platform>().AsNoTracking().Select(p => new { p.Id, p.Name }).ToListAsync(_ct))
            platforms.TryAdd(row.Name, row.Id);

        var existing = (await _db.Set<PlatformCampaign>().AsNoTracking()
                .Select(x => new { x.PlatformId, x.CampaignId })
                .ToListAsync(_ct))
            .Select(x => (x.PlatformId, x.CampaignId))
            .ToHashSet();

        var created = 0;
        foreach (var rule in PlatformCampaignSeedRules.Links)
        {
            if (!campaigns.TryGetValue(rule.CampaignTitle, out var campaignId))
                throw new InvalidOperationException(
                    "Seed: PlatformCampaign needs Campaign \"" + rule.CampaignTitle + "\". Seed Campaign first.");

            if (!platforms.TryGetValue(rule.PlatformName, out var platformId))
                throw new InvalidOperationException(
                    "Seed: PlatformCampaign needs Platform \"" + rule.PlatformName + "\". Seed Platform first.");

            if (!existing.Add((platformId, campaignId)))
                continue;

            _db.Add(new PlatformCampaign(platformId, campaignId));
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-platform-campaign] PlatformCampaign: " + created + " new rows");
    }
}
