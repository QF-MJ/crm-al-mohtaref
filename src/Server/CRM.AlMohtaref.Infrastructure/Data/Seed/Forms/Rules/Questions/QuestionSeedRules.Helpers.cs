using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;

// Target = null only for Skip. Field = Field.Name of the field the answer is written into.
internal static partial class QuestionSeedRules
{
    // ------------------------------------------------------------ helpers

    private static OptionRule[] WhenToStart()
    {
        return new[]
        {
            Opt("فوراً", "يرغب بالبدء فوراً", "عميل ساخن"),
            Opt("خلال أسبوع", "يرغب بالبدء خلال أسبوع"),
            Opt("خلال شهر", "يرغب بالبدء خلال شهر"),
            Opt("لاحقاً", "يرغب بالبدء لاحقاً"),
        };
    }

    private static QuestionRule FromField(string key)
    {
        return Text(FieldSeedRules.Fields[key].QuestionText, key);
    }

    // a free-text answer written into a field; the Target comes from the field name ("Contact.FullName" -> Contact),
    // a field that is not a Contact / Student column (Platform) has the Target None
    private static QuestionRule Text(string text, string fieldKey)
    {
        QuestionTarget target = Enum.TryParse<QuestionTarget>(fieldKey.Split('.')[0], out var parsed) ? parsed : QuestionTarget.None;
        return new QuestionRule(text, QuestionType.Text, target, fieldKey, Array.Empty<OptionRule>());
    }

    private static QuestionRule Skip(string text)
    {
        return new QuestionRule(text, QuestionType.Skip, null, null, Array.Empty<OptionRule>());
    }

    private static QuestionRule Ask(string text, QuestionType type, QuestionTarget target, params OptionRule[] options)
    {
        return new QuestionRule(text, type, target, null, options);
    }

    private static OptionRule Opt(string text, params string[] tags)
    {
        return new OptionRule(text, tags);
    }

    private static QuestionRule[] Join(params QuestionRule[][] parts)
    {
        return parts.SelectMany(p => p).ToArray();
    }
}
