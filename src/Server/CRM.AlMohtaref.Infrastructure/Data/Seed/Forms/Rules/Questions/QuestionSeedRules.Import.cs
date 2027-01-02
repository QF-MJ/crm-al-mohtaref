using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;

// Target = null only for Skip. Field = Field.Name of the field the answer is written into.
internal static partial class QuestionSeedRules
{
    // ------------------------------------------------------------ Import: tab Programming_Leads

    private static QuestionRule[]? _importProgramming;
    public static QuestionRule[] ImportProgramming => _importProgramming ??= Join(SkippedColumns, CampaignFieldColumns, new[]
    {
        Text("full_name", "Contact.FullName"),
        Text("phone", "Contact.PhoneNumber"),

        Ask("عمر_الطفل؟", QuestionType.Choice, QuestionTarget.Student,
            Opt("6 سنوات", "العمر 6-9 سنوات"),
            Opt("8 سنوات", "العمر 6-9 سنوات"),
            Opt("10 سنوات", "العمر 10-14 سنة"),
            Opt("12 سنة", "العمر 10-14 سنة"),
            Opt("14 سنة", "العمر 10-14 سنة")),

        Text("اسم_الطفل؟", "Student.FullName"),

        // a Choice: the Winter sheets have a third answer ("يمكننا_تأمين_لابتوب") and Question.Text is shared
        Ask("هل_يتوفر_جهاز_للطفل؟", QuestionType.Choice, QuestionTarget.Student,
            Opt("نعم", "يتوفر جهاز للطفل"),
            Opt("لا", "لا يتوفر جهاز للطفل")),

        // the sheet holds levels (4 different answers), so this one is a Choice, not a Boolean
        Ask("هل_لدى_الطفل_خبرة_سابقة_بالبرمجة؟", QuestionType.Choice, QuestionTarget.Student,
            Opt("لا، هذه أول تجربة", "مبتدئ في البرمجة"),
            Opt("لديه خبرة بسيطة", "لديه خبرة سابقة بالبرمجة"),
            Opt("متوسط", "لديه خبرة سابقة بالبرمجة"),
            Opt("متقدم", "لديه خبرة سابقة بالبرمجة")),

        Ask("الهدف_من_التسجيل", QuestionType.MultipleChoice, QuestionTarget.Student,
            Opt("تنمية التفكير المنطقي", "الهدف: تنمية التفكير المنطقي"),
            Opt("تنمية المهارات", "الهدف: تنمية التفكير المنطقي"),
            Opt("استغلال الوقت", "الهدف: استغلال الوقت"),
            Opt("التخصص مستقبلاً", "الهدف: التخصص مستقبلاً"),
            Opt("الرغبة بالتخصص مستقبلاً", "الهدف: التخصص مستقبلاً")),

        Ask("متى_ترغب_بالبدء؟", QuestionType.Choice, QuestionTarget.Contact, WhenToStart()),

        Ask("هل_توافق_على_أن_يحضر_طفلك_الجلسات_أونلاين؟", QuestionType.Boolean, QuestionTarget.Contact,
            Opt("نعم", "يوافق على الدراسة أونلاين"),
            Opt("لا", "لا يوافق على الدراسة أونلاين")),
    });

    // ------------------------------------------------------------ Import: tab English_Leads

    private static QuestionRule[]? _importEnglish;
    public static QuestionRule[] ImportEnglish => _importEnglish ??= Join(SkippedColumns, CampaignFieldColumns, new[]
    {
        Text("full_name", "Contact.FullName"),
        Text("phone", "Contact.PhoneNumber"),

        Ask("ابني_السنة_القادمة_في_الصف", QuestionType.Choice, QuestionTarget.Student,
            Opt("الصف الأول", "المرحلة: الصفوف 1-3"),
            Opt("الصف الثالث", "المرحلة: الصفوف 1-3"),
            Opt("الصف الخامس", "المرحلة: الصفوف 4-6"),
            Opt("الصف السادس", "المرحلة: الصفوف 4-6"),
            Opt("الصف الثامن", "المرحلة: الصفوف 7-9")),

        Text("اسم_الطفل", "Student.FullName"),

        Ask("مستوى_الطفل_باللغة_الانجليزية", QuestionType.Choice, QuestionTarget.Student,
            Opt("مبتدئ", "مستوى الإنجليزية: مبتدئ"),
            Opt("متوسط", "مستوى الإنجليزية: متوسط"),
            Opt("محادثة", "مستوى الإنجليزية: محادثة")),

        Ask("ما النمط الذي تفضله لطفلك في هذا البرنامج؟", QuestionType.Choice, QuestionTarget.Student,
            Opt("مجموعات تفاعلية", "النمط: مجموعات تفاعلية"),
            Opt("جلسات فردية 1-on-1", "النمط: جلسات فردية"),
            Opt("نمط دمج خاص", "النمط: دمج خاص")),

        Ask("المحافظة", QuestionType.Choice, QuestionTarget.Contact,
            Governorates.Select(g => Opt(g, "المحافظة: " + g)).ToArray()),

        Ask("الهدف_من_التسجيل", QuestionType.MultipleChoice, QuestionTarget.Student,
            Opt("تقوية في المدرسة", "الهدف: التقوية في المدرسة"),
            Opt("تطوير المحادثة", "الهدف: تطوير المحادثة"),
            Opt("التأسيس من الصفر", "الهدف: التأسيس من الصفر"),
            Opt("التغلب على الخجل", "الهدف: تطوير المحادثة")),

        Ask("متى_ترغب_بالبدء؟", QuestionType.Choice, QuestionTarget.Contact, WhenToStart()),

        Ask("هل_توافق_على_أن_يحضر_طفلك_الجلسات_أونلاين؟", QuestionType.Boolean, QuestionTarget.Contact,
            Opt("نعم", "يوافق على الدراسة أونلاين"),
            Opt("لا", "لا يوافق على الدراسة أونلاين")),
    });
}
