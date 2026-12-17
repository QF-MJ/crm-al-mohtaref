namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;

// The options of one set, in order. OptionTexts refer to Option.OptionText.
internal sealed record OptionSetRule(string[] OptionTexts);

internal static class OptionSetSeedRules
{
    // one set per distinct list of options used by a question (the same options = the same set).
    // OptionSetSeeder dedupes again by the content hash, exactly like UpdateQuestionCommandHandler.
    public static readonly OptionSetRule[] Sets = QuestionSeedRules.All
        .Where(q => q.Options.Length > 0)
        .Select(q => q.Options.Select(o => o.Text).ToArray())
        .DistinctBy(texts => string.Join("\u001F", texts), StringComparer.OrdinalIgnoreCase)
        .Select(texts => new OptionSetRule(texts))
        .ToArray();
}
