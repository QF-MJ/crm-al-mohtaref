using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;

// Target = null only for Skip. Field = Field.Name of the field the answer is written into.
internal static partial class QuestionSeedRules
{
    // ------------------------------------------------------------ Winter programming spreadsheet (campaign with a Google sheet)
    // Columns of the lead tabs of Al-Mohtaref_Winter_Program_oct.xlsx. Options = the distinct answers found in those tabs
    // (only the answers: no name, phone or any lead row is read into the seed).

    private static QuestionRule[]? _metaColumns;
    private static QuestionRule[] MetaColumns => _metaColumns ??= new QuestionRule[]
    {
        Skip("id"),
        Skip("created_time"),
        Skip("ad_id"),
        Skip("ad_name"),
        Skip("adset_id"),
        Skip("adset_name"),
        Skip("campaign_id"),
        Skip("campaign_name"),
        Skip("form_id"),
        Skip("form_name"),
        Skip("is_organic"),
    };

    private static QuestionRule[]? _winterContact;
    private static QuestionRule[] WinterContact => _winterContact ??= new QuestionRule[]
    {
        FromField("Platform"),
        Text("full_name", "Contact.FullName"),
        Text("phone_number", "Contact.PhoneNumber"),
        FromField("Student.CampaignLeads.Status"),
        Text("اسم_الطفل؟", "Student.FullName"),
    };

    private static OptionRule[] WinterOnline()
    {
        return new[]
        {
            Opt("نعم،_أوافق", "يوافق على الدراسة أونلاين"),
            Opt("لا،_أفضل_حضوري", "لا يوافق على الدراسة أونلاين"),
        };
    }

    private static OptionRule[] WinterGoals()
    {
        return new[]
        {
            Opt("تطوير_مهارات_المستقبل", "الهدف: تطوير مهارات المستقبل"),
            Opt("تجربة_تعليم_جديدة", "الهدف: تجربة تعليم جديدة"),
            Opt("استغلال_وقت_الطفل", "الهدف: استغلال الوقت"),
            Opt("اهتمام_بالتكنولوجيا", "الهدف: الاهتمام بالتكنولوجيا"),
        };
    }

    private static OptionRule[] WinterDays()
    {
        return new[] { "السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة" }
            .Select(day => Opt(day, "يوم الحضور المفضل: " + day))
            .ToArray();
    }

    private static QuestionRule[]? _winterCommon;
    private static QuestionRule[] WinterCommon => _winterCommon ??= new QuestionRule[]
    {
        Ask("عمر_الطفل؟", QuestionType.Choice, QuestionTarget.Student,
            Opt("6–8", "العمر 6-9 سنوات"),
            Opt("9–12", "العمر 9-12 سنة"),
            Opt("13–15", "العمر 13-15 سنة")),

        Ask("هل_يتوفر_جهاز_للطفل؟", QuestionType.Choice, QuestionTarget.Student,
            Opt("نعم", "يتوفر جهاز للطفل"),
            Opt("لا", "لا يتوفر جهاز للطفل"),
            Opt("يمكننا_تأمين_لابتوب", "يمكن تأمين جهاز للطفل")),

        Ask("_الهدف_من_التسجيل", QuestionType.MultipleChoice, QuestionTarget.Student, WinterGoals()),

        Ask("_متى_ترغب_بالبدء؟", QuestionType.Choice, QuestionTarget.Contact,
            Opt("نعم"), Opt("لا")),   // shared with other questions: see OptionSeedRules (generic tag)

        Ask("اختر_الفترات_التي_تفضل_أن_تكون_الدورة_بها_", QuestionType.Choice, QuestionTarget.Contact,
            Opt("10-12_صباحاً", "الفترة المفضلة: 10-12 صباحاً"),
            Opt("12-2_ظهراً", "الفترة المفضلة: 12-2 ظهراً"),
            Opt("2-4_عصراً", "الفترة المفضلة: 2-4 عصراً"),
            Opt("4-6_عصراً", "الفترة المفضلة: 4-6 عصراً"),
            Opt("6-8_مساء", "الفترة المفضلة: 6-8 مساء")),

        Ask("جلسة_واحدة_اسبوعيا_طيلة_الفصل_الاول_+_اشتراك_التطبيق_التعليمي_مجانا,_قيمة_الاشتراك_هي_٨٥٠٠_ل.س.ج._اي_خيار_اقرب_لوضعك_الحالي؟_",
            QuestionType.Choice, QuestionTarget.Contact,
            Opt("السعر_مناسب_ويمكنني_التسجيل_إذا_ناسبتني_التفاصيل.", "السعر: مناسب"),
            Opt("أحتاج_معرفة_تفاصيل_البرنامج_قبل_الحكم_على_السعر.", "السعر: يحتاج تفاصيل البرنامج"),
            Opt("السعر_أعلى_من_الميزانية_المخصصة_حالياً.", "السعر: أعلى من الميزانية"),
            Opt("السعر_يحتاج_مني_ترتيباً_أو_تقسيطاً.", "السعر: يحتاج تقسيط")),
    };

    // tabs "AD Leads" and "Winter Programming 2026 - Highe" (same form: with the governorate question)
    private static QuestionRule[]? _winterGovernorate;
    private static QuestionRule[] WinterGovernorate => _winterGovernorate ??= new QuestionRule[]
    {
        Ask("المحافظة؟", QuestionType.Choice, QuestionTarget.Contact,
            new[]
            {
                "ريف_دمشق", "دمشق", "حلب", "حمص", "حماة", "اللاذقية", "طرطوس",
                "إدلب", "درعا", "السويداء", "القنيطرة", "دير_الزور", "الرقة"
            }.Select(g => Opt(g, "المحافظة: " + g.Replace('_', ' '))).ToArray()),

        Ask("هل_توافقين_على_أن_يحضر_طفلك_الجلسات_أونلاين؟", QuestionType.Boolean, QuestionTarget.Contact, WinterOnline()),

        Ask("اختاري_الأيام_التي_تناسب_طفلك_لحضور_الدورة", QuestionType.Choice, QuestionTarget.Contact, WinterDays()),
    };

    private static QuestionRule[]? _winterAdLeads;
    public static QuestionRule[] WinterAdLeads => _winterAdLeads ??= Join(MetaColumns, WinterContact, WinterCommon, WinterGovernorate);

    private static QuestionRule[]? _winterMain;
    public static QuestionRule[] WinterMain => _winterMain ??= Join(WinterAdLeads, new[] { Skip("Priority") });

    // tab "Sheet9" (the first form: no governorate question, "توافق" / "اختر" wording)
    private static QuestionRule[]? _winterSheet9;
    public static QuestionRule[] WinterSheet9 => _winterSheet9 ??= Join(MetaColumns, WinterContact, WinterCommon, new[]
    {
        Ask("هل_توافق_على_أن_يحضر_طفلك_الجلسات_أونلاين؟", QuestionType.Boolean, QuestionTarget.Contact, WinterOnline()),

        Ask("اختر_الأيام_التي_تناسب_طفلك_لحضور_الدورة", QuestionType.Choice, QuestionTarget.Contact, WinterDays()),
    });
}
