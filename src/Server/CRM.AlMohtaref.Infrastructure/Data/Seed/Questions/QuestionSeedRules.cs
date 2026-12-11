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

        Ask("هل_يتوفر_جهاز_للطفل؟", QuestionType.Boolean, QuestionTarget.Student,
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
    public static readonly QuestionRule[] All = Join(ImportProgramming, ImportEnglish, LegacyProgramming, LegacyEnglish);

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
    // a field that is not a Contact / Student column has no Target
    private static QuestionRule Text(string text, string field)
    {
        QuestionTarget? target = string.Equals(field, "Platform", StringComparison.OrdinalIgnoreCase)
            ? QuestionTarget.None
            : Enum.TryParse<QuestionTarget>(field.Split('.')[0], out var parsed) ? parsed : null;

        return new QuestionRule(text, QuestionType.Text, target, field, Array.Empty<OptionRule>());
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
