using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// Field = Field.Name (null = the configuration is not tied to a field)
internal sealed record QuestionConfigurationRule(QuestionType Type, QuestionTarget? Target, string? Field);

internal static class QuestionConfigurationSeedRules
{
    // same key everywhere (QuestionRule.ConfigKey, QuestionSeeder lookup)
    public static string Key(QuestionType type, QuestionTarget? target, string? field)
    {
        return type + "|" + target + "|" + field;
    }

    public static readonly QuestionConfigurationRule[] Configurations = Build();

    private static QuestionConfigurationRule[] Build()
    {
        var rules = new List<QuestionConfigurationRule>();

        // every stored field has the configuration of its type: Text answers are written into that field.
        // The Target is the first part of the field name (Contact.* -> Contact, Student.* -> Student).
        // "Platform" is not Contact / Student, so its Target is null (none); in the other branch it is QuestionTarget.None.
        foreach (var key in FieldSeedRules.Fields.Keys)
        {
            if (string.Equals(key, "Platform", StringComparison.OrdinalIgnoreCase))
            {
                rules.Add(new QuestionConfigurationRule(QuestionType.Text, QuestionTarget.None, key));
            }
            else
            {
                QuestionTarget? target = Enum.TryParse<QuestionTarget>(key.Split('.')[0], out var parsed)
                    ? parsed
                    : null;
                rules.Add(new QuestionConfigurationRule(QuestionType.Text, target, key));
            }
        }


        // Choice-like configurations are target-specific.
        foreach (var target in new[] { QuestionTarget.Student, QuestionTarget.Contact })
        {
            rules.Add(new QuestionConfigurationRule(QuestionType.Choice, target, null));
            rules.Add(new QuestionConfigurationRule(QuestionType.MultipleChoice, target, null));
            rules.Add(new QuestionConfigurationRule(QuestionType.Boolean, target, null));
        }

        // Skip is a global configuration and has no target (the column is not imported).
        rules.Add(new QuestionConfigurationRule(QuestionType.Skip, null, null));

        return rules.ToArray();
    }
}
