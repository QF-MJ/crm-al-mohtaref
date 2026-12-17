namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;

internal sealed record OptionRule(string Text, string[] Tags);

internal static class OptionSeedRules
{
    private static readonly (OptionRule[] Rules, string[] Conflicts) Built = Build();

    // one rule per option text: Option.OptionText is unique, so an option is shared by every question that uses it
    public static OptionRule[] Options => Built.Rules;

    // option texts used with different tags in different questions (e.g. "نعم", "لا", "متوسط").
    // One Option row cannot carry different tags per question, so such an option keeps only the tags common to all its uses;
    // when there is none it gets a generic tag "إجابة: <text>" (created by OptionTagSeeder if missing).
    public static string[] Conflicts => Built.Conflicts;

    private static (OptionRule[] Rules, string[] Conflicts) Build()
    {
        var groups = new Dictionary<string, List<OptionRule>>(StringComparer.OrdinalIgnoreCase);
        var order = new List<string>();

        foreach (var option in QuestionSeedRules.All.SelectMany(q => q.Options))
        {
            if (!groups.TryGetValue(option.Text, out var uses))
            {
                groups[option.Text] = uses = new List<OptionRule>();
                order.Add(option.Text);
            }

            uses.Add(option);
        }

        var rules = new List<OptionRule>();
        var conflicts = new List<string>();

        foreach (var text in order)
        {
            var uses = groups[text];
            var tagSets = uses
                .Select(o => o.Tags.Distinct(StringComparer.OrdinalIgnoreCase).ToArray())
                .ToList();

            var common = tagSets
                .Skip(1)
                .Aggregate(tagSets[0].AsEnumerable(), (acc, set) => acc.Intersect(set, StringComparer.OrdinalIgnoreCase))
                .ToArray();

            if (tagSets.Any(set => set.Length != common.Length))
            {
                conflicts.Add(text);

                if (common.Length == 0)
                    common = new[] { "إجابة: " + text.Replace('_', ' ') };
            }

            rules.Add(new OptionRule(uses[0].Text, common));
        }

        return (rules.ToArray(), conflicts.ToArray());
    }
}
