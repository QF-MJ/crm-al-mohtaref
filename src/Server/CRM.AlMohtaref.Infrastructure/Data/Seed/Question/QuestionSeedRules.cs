using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed;


internal sealed record FieldRule(string DisplayName, string QuestionText);

internal sealed record OptionRule(string Text, string[] Tags);

internal sealed record QuestionRule(string Text, QuestionType Type, QuestionTarget Target, string? Field, OptionRule[] Options);

internal sealed record SheetRule(string Name, QuestionRule[] Questions);


internal static class QuestionSeedRules
{

    public static readonly Dictionary<string, FieldRule> Fields = new()
    {
        ["Contact.FullName"]    = new("اسم ولي الأمر",  "اسم ولي الأمر؟"),
        ["Contact.PhoneNumber"] = new("رقم الهاتف",     "رقم الهاتف؟"),
        ["Student.FullName"]    = new("اسم الطفل",      "اسم الطفل؟"),
    };

    private static readonly QuestionRule[] CommonStart =
    {
        FromField("Contact.FullName"),
        FromField("Contact.PhoneNumber"),
        FromField("Student.FullName"),
    };

    private static readonly QuestionRule[] CommonEnd =
    {
        Ask("متى ترغب بالبدء؟", QuestionType.Choice, QuestionTarget.Contact,
            Opt("فوراً", "يرغب بالبدء فوراً", "عميل ساخن"),
            Opt("خلال شهر", "يرغب بالبدء خلال شهر"),
            Opt("لاحقاً", "يرغب بالبدء لاحقاً")),

        Ask("هل توافق على أن يحضر طفلك الجلسات أونلاين؟", QuestionType.Boolean, QuestionTarget.Contact,
            Opt("نعم، أوافق على الدراسة أونلاين", "يوافق على الدراسة أونلاين"),
            Opt("لا، أفضّل الحضور الفيزيائي", "لا يوافق على الدراسة أونلاين")),
    };

    private static readonly string[] Governorates =
    {
        "دمشق", "ريف دمشق", "حلب", "حمص", "حماة", "اللاذقية", "طرطوس",
        "إدلب", "درعا", "السويداء", "القنيطرة", "دير الزور", "الحسكة", "الرقة"
    };


    public static readonly Dictionary<string, SheetRule> Sheets = new()
    {
        ["البرمجة للأطفال"] = new("نموذج برمجة", Join(CommonStart, new[]
        {
            Ask("عمر الطفل؟", QuestionType.Choice, QuestionTarget.Student,
                Opt("6-9 سنوات", "العمر 6-9 سنوات"),
                Opt("10-14 سنة", "العمر 10-14 سنة")),

            Ask("هل يتوفر جهاز للطفل؟", QuestionType.Boolean, QuestionTarget.Student,
                Opt("نعم، يتوفر جهاز", "يتوفر جهاز للطفل"),
                Opt("لا، لا يتوفر جهاز", "لا يتوفر جهاز للطفل")),

            Ask("هل لدى الطفل خبرة سابقة بالبرمجة؟", QuestionType.Boolean, QuestionTarget.Student,
                Opt("نعم، لديه خبرة سابقة", "لديه خبرة سابقة بالبرمجة"),
                Opt("لا، مبتدئ", "مبتدئ في البرمجة")),

            Ask("الهدف من التسجيل؟", QuestionType.MultipleChoice, QuestionTarget.Student,
                Opt("تنمية مهارات التفكير المنطقي", "الهدف: تنمية التفكير المنطقي"),
                Opt("استغلال الوقت", "الهدف: استغلال الوقت"),
                Opt("التخصص مستقبلاً", "الهدف: التخصص مستقبلاً")),
        }, CommonEnd)),

        ["اللغة الإنجليزية للأطفال"] = new("نموذج إنجليزي", Join(CommonStart, new[]
        {
            Ask("ابني السنة القادمة في الصف", QuestionType.Choice, QuestionTarget.Student,
                Opt("من الأول إلى الثالث", "المرحلة: الصفوف 1-3"),
                Opt("من الرابع إلى السادس", "المرحلة: الصفوف 4-6"),
                Opt("من السابع إلى التاسع", "المرحلة: الصفوف 7-9")),

            Ask("مستوى الطفل باللغة الإنجليزية؟", QuestionType.Choice, QuestionTarget.Student,
                Opt("مبتدئ", "مستوى الإنجليزية: مبتدئ"),
                Opt("متوسط", "مستوى الإنجليزية: متوسط"),
                Opt("جيد في المحادثة", "مستوى الإنجليزية: محادثة")),

            Ask("ما النمط الذي تفضله لطفلك في هذا البرنامج؟", QuestionType.Choice, QuestionTarget.Student,
                Opt("جلسات فردية", "النمط: جلسات فردية"),
                Opt("مجموعات تفاعلية", "النمط: مجموعات تفاعلية"),
                Opt("دمج خاص", "النمط: دمج خاص")),


            Ask("المحافظة", QuestionType.Choice, QuestionTarget.Contact,
                Governorates.Select(g => Opt(g, "المحافظة: " + g)).ToArray()),

            Ask("الهدف من التسجيل؟", QuestionType.MultipleChoice, QuestionTarget.Student,
                Opt("التقوية في المدرسة", "الهدف: التقوية في المدرسة"),
                Opt("تطوير المحادثة", "الهدف: تطوير المحادثة"),
                Opt("التأسيس من الصفر", "الهدف: التأسيس من الصفر")),
        }, CommonEnd)),
    };

    // ------------------------------------------------------------ helpers
    private static QuestionRule FromField(string key)
    {
        var rule = Fields[key];
        var target = Enum.Parse<QuestionTarget>(key.Split('.')[0]);
        return new QuestionRule(rule.QuestionText, QuestionType.Text, target, key, Array.Empty<OptionRule>());
    }

    private static QuestionRule Ask(string text, QuestionType type, QuestionTarget target, params OptionRule[] options)
    {
        return new QuestionRule(text, type, target, null, options);
    }

    private static OptionRule Opt(string text, params string[] tags)
    {
        return new OptionRule(text, tags);
    }

    private static QuestionRule[] Join(QuestionRule[] start, QuestionRule[] middle, QuestionRule[] end)
    {
        return start.Concat(middle).Concat(end).ToArray();
    }
}
