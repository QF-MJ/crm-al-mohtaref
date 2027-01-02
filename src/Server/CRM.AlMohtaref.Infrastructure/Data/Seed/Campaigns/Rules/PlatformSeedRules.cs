namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Campaigns.Rules;

internal static class PlatformSeedRules
{
    // Platform.Name. These are the values of the "platform" column of the lead sheets ("fb", "ig"):
    // the import turns the cell into the PlatformCampaign of the campaign by matching it with the name.
    public static readonly string[] Platforms = { "fb", "ig" };
}
