namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Campaigns.Rules;

internal sealed record PlatformCampaignRule(string CampaignTitle, string PlatformName);

internal static class PlatformCampaignSeedRules
{
    // the platforms of every campaign listed in CampaignSeedRules
    public static readonly PlatformCampaignRule[] Links = CampaignSeedRules.Campaigns
        .SelectMany(c => c.Platforms.Select(p => new PlatformCampaignRule(c.Title, p)))
        .ToArray();
}
