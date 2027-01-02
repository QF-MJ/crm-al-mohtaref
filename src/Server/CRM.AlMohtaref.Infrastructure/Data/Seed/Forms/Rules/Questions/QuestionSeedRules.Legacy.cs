using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;

// Target = null only for Skip. Field = Field.Name of the field the answer is written into.
internal static partial class QuestionSeedRules
{
    // ------------------------------------------------------------ Legacy (previous rules, unchanged)

    private static QuestionRule[]? _legacyStart;
    private static QuestionRule[] LegacyStart => _legacyStart ??= new QuestionRule[]
    {
        FromField("Contact.FullName"),
        FromField("Contact.PhoneNumber"),
        FromField("Student.FullName"),
    };

    private static QuestionRule[]? _legacyEnd;
    private static QuestionRule[] LegacyEnd => _legacyEnd ??= new QuestionRule[]
    {
        Ask("متى ترغب بالبدء؟", QuestionType.Choice, QuestionTarget.Contact,
            Opt("فوراً", "يرغب بالبدء فوراً", "عميل ساخن"),
            Opt("خلال شهر", "يرغب بالبدء خلال شهر"),
            Opt("لاحقاً", "يرغب بالبدء لاحقاً")),

        Ask("هل توافق على أن يحضر طفلك الجلسات أونلاين؟", QuestionType.Boolean, QuestionTarget.Contact,
            Opt("نعم، أوافق على الدراسة أونلاين", "يوافق على الدراسة أونلاين"),
            Opt("لا، أفضّل الحضور الفيزيائي", "لا يوافق على الدراسة أونلاين")),
    };

    private static QuestionRule[]? _legacyProgramming;
    public static QuestionRule[] LegacyProgramming => _legacyProgramming ??= Join(SkippedColumns, CampaignFieldColumns, LegacyStart, new[]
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
    }, LegacyEnd);

    private static QuestionRule[]? _legacyEnglish;
    public static QuestionRule[] LegacyEnglish => _legacyEnglish ??= Join(SkippedColumns, CampaignFieldColumns, LegacyStart, new[]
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
    }, LegacyEnd);
}
