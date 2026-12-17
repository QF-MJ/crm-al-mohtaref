namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;

internal sealed record OptionTagRule(string OptionText, string TagName);

internal static class OptionTagSeedRules
{
    // (option, tag) pairs, taken from the resolved option rules (see OptionSeedRules.Conflicts)
    public static readonly OptionTagRule[] Pairs = OptionSeedRules.Options
        .SelectMany(o => o.Tags.Select(t => new OptionTagRule(o.Text, t)))
        .ToArray();

    // every tag name the pairs refer to. Tags already in the database (SeedRules.Lookups["Tag"]) are reused,
    // the missing ones are created by OptionTagSeeder.
    public static readonly string[] Tags = Pairs
        .Select(p => p.TagName)
        .Distinct(StringComparer.OrdinalIgnoreCase)
        .ToArray();
}
