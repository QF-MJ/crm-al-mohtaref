namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;

internal sealed record OptionSetItemRule(OptionSetRule Set, string OptionText);

internal static class OptionSetItemSeedRules
{
    // one item per (set, option) of every set rule
    public static readonly OptionSetItemRule[] Items = OptionSetSeedRules.Sets
        .SelectMany(s => s.OptionTexts.Select(t => new OptionSetItemRule(s, t)))
        .ToArray();
}
