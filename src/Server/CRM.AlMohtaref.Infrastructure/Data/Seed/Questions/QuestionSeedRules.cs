using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// Target = null only for Skip. Field = Field.Name of the field the answer is written into.
internal sealed record QuestionRule(string Text, QuestionType Type, QuestionTarget? Target, string? Field, OptionRule[] Options)
{
    public string ConfigKey => QuestionConfigurationSeedRules.Key(Type, Target, Field);
}

// One question = one column of the lead sheet (Question.Text is unique).
//
// Two sets of questions live here:
//  - Import*  : the exact column headers of google_sheets_import_test.xlsx (tabs Programming_Leads / English_Leads),
//               so the import test works without editing any rule.
//  - Legacy*  : the questions that existed before (spaced wording), unchanged.
//
// Columns that only describe the ad (id, campaign, ad set...) are NOT imported: type Skip, no Target.
// The lead status is stored in its own field (the platform will be too, in the other branch).
internal static class QuestionSeedRules
{
    private static readonly string[] Governorates =
    {
        "دمشق", "ريف دمشق", "حلب", "حمص", "حماة", "اللاذقية", "طرطوس",
        "إدلب", "درعا", "السويداء", "القنيطرة", "دير الزور", "الحسكة", "الرقة"
    };

    // ------------------------------------------------------------ shared by every form

    public static readonly QuestionRule[] SkippedColumns =
    {
        Skip("id"),
        Skip("created_time"),
        Skip("campaign_id"),
        Skip("campaign_name"),
        Skip("adset_name"),
        Skip("ad_name"),
        Skip("is_organic"),
    };

    // campaign columns that are stored in a Field of their own
    public static readonly QuestionRule[] CampaignFieldColumns =
    {
        FromField("Student.CampaignLeads.Status"),
        FromField("Platform"),
        // other branch: replace the "Platform" line above with this one
        // FromField(SpecialFields.Platform),
    };

    // ------------------------------------------------------------ Import: tab Programming_Leads

    public static readonly QuestionRule[] ImportProgramming = Join(SkippedColumns, CampaignFieldColumns, new[]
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

    public static readonly QuestionRule[] ImportEnglish = Join(SkippedColumns, CampaignFieldColumns, new[]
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

    // ------------------------------------------------------------ Winter programming spreadsheet (campaign with a Google sheet)
    // Columns of the lead tabs of Al-Mohtaref_Winter_Program_oct.xlsx. Options = the distinct answers found in those tabs
    // (only the answers: no name, phone or any lead row is read into the seed).

    private static readonly QuestionRule[] MetaColumns =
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

    private static readonly QuestionRule[] WinterContact =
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

    private static readonly QuestionRule[] WinterCommon =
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
    private static readonly QuestionRule[] WinterGovernorate =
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

    public static readonly QuestionRule[] WinterAdLeads = Join(MetaColumns, WinterContact, WinterCommon, WinterGovernorate);

    public static readonly QuestionRule[] WinterMain = Join(WinterAdLeads, new[] { Skip("Priority") });

    // tab "Sheet9" (the first form: no governorate question, "توافق" / "اختر" wording)
    public static readonly QuestionRule[] WinterSheet9 = Join(MetaColumns, WinterContact, WinterCommon, new[]
    {
        Ask("هل_توافق_على_أن_يحضر_طفلك_الجلسات_أونلاين؟", QuestionType.Boolean, QuestionTarget.Contact, WinterOnline()),

        Ask("اختر_الأيام_التي_تناسب_طفلك_لحضور_الدورة", QuestionType.Choice, QuestionTarget.Contact, WinterDays()),
    });

    // ------------------------------------------------------------ Legacy (previous rules, unchanged)

    private static readonly QuestionRule[] LegacyStart =
    {
        FromField("Contact.FullName"),
        FromField("Contact.PhoneNumber"),
        FromField("Student.FullName"),
    };

    private static readonly QuestionRule[] LegacyEnd =
    {
        Ask("متى ترغب بالبدء؟", QuestionType.Choice, QuestionTarget.Contact,
            Opt("فوراً", "يرغب بالبدء فوراً", "عميل ساخن"),
            Opt("خلال شهر", "يرغب بالبدء خلال شهر"),
            Opt("لاحقاً", "يرغب بالبدء لاحقاً")),

        Ask("هل توافق على أن يحضر طفلك الجلسات أونلاين؟", QuestionType.Boolean, QuestionTarget.Contact,
            Opt("نعم، أوافق على الدراسة أونلاين", "يوافق على الدراسة أونلاين"),
            Opt("لا، أفضّل الحضور الفيزيائي", "لا يوافق على الدراسة أونلاين")),
    };

    public static readonly QuestionRule[] LegacyProgramming = Join(SkippedColumns, CampaignFieldColumns, LegacyStart, new[]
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

    public static readonly QuestionRule[] LegacyEnglish = Join(SkippedColumns, CampaignFieldColumns, LegacyStart, new[]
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

    // Every question rule of every form, duplicates included. A question that appears in several forms
    // (same Text) is created once (QuestionSeeder), but each form keeps its own options (OptionSet).
    public static readonly QuestionRule[] All = Join(ImportProgramming, ImportEnglish, WinterMain, WinterSheet9, LegacyProgramming, LegacyEnglish);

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
