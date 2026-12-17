using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Campaigns.Rules;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Campaigns.Seeders;

// Platform: no parents. Only the platforms of PlatformSeedRules (fb, ig) are kept.
//  1. the missing ones are added;
//  2. any other platform is unlinked: the leads of its PlatformCampaigns move to the campaign's PlatformCampaign
//     of an allowed platform (created if the campaign has none), then the extra PlatformCampaigns and the extra
//     Platforms are removed. Only tracked EF operations are used (no ExecuteDelete, no Wipe).
internal sealed class PlatformSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public PlatformSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var allowed = new HashSet<string>(PlatformSeedRules.Platforms, StringComparer.OrdinalIgnoreCase);

        var existing = (await _db.Set<Platform>().AsNoTracking().Select(p => p.Name).ToListAsync(_ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var created = 0;
        foreach (var name in PlatformSeedRules.Platforms)
        {
            if (!existing.Add(name))
                continue;

            _db.Add(new Platform(name));
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();

        var platforms = await _db.Set<Platform>().AsNoTracking().Select(p => new { p.Id, p.Name }).ToListAsync(_ct);
        var extraIds = platforms.Where(p => !allowed.Contains(p.Name)).Select(p => p.Id).ToList();
        var keepIds = platforms.Where(p => allowed.Contains(p.Name)).OrderBy(p => p.Name).Select(p => p.Id).ToList();

        var unlinked = 0;
        var removedPlatforms = 0;

        if (extraIds.Count > 0)
        {
            var extraLinks = await _db.Set<PlatformCampaign>().Where(x => extraIds.Contains(x.PlatformId)).ToListAsync(_ct);

            // 1) make sure every affected campaign has a PlatformCampaign of an allowed platform
            var keepLinks = await _db.Set<PlatformCampaign>().Where(x => keepIds.Contains(x.PlatformId)).ToListAsync(_ct);
            var target = new Dictionary<Guid, PlatformCampaign>();
            foreach (var link in keepLinks)
                target.TryAdd(link.CampaignId, link);

            foreach (var campaignId in extraLinks.Select(x => x.CampaignId).Distinct())
            {
                if (target.ContainsKey(campaignId))
                    continue;

                var replacement = new PlatformCampaign(keepIds[0], campaignId);
                _db.Add(replacement);
                target[campaignId] = replacement;
            }

            await _db.SaveChangesAsync(_ct);

            // 2) move the leads (CampaignLead.PlatformCampaignId is a required FK) to the replacement link
            var extraLinkIds = extraLinks.Select(x => x.Id).ToList();
            var leads = await _db.Set<CampaignLead>().Where(l => extraLinkIds.Contains(l.PlatformCampaignId!.Value)).ToListAsync(_ct);
            var campaignOf = extraLinks.ToDictionary(x => x.Id, x => x.CampaignId);
            foreach (var lead in leads)
                _db.Entry(lead).Property("PlatformCampaignId").CurrentValue = target[campaignOf[lead.PlatformCampaignId!.Value]].Id;

            await _db.SaveChangesAsync(_ct);

            // 3) remove the extra links, then the extra platforms
            _db.RemoveRange(extraLinks);
            unlinked = extraLinks.Count;
            await _db.SaveChangesAsync(_ct);

            var extraPlatforms = await _db.Set<Platform>().Where(p => extraIds.Contains(p.Id)).ToListAsync(_ct);
            _db.RemoveRange(extraPlatforms);
            removedPlatforms = extraPlatforms.Count;
            await _db.SaveChangesAsync(_ct);
        }

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-platform] Platform: " + created + " new rows, " + removedPlatforms + " extra platforms removed, "
                          + unlinked + " campaign links unlinked");
    }
}
