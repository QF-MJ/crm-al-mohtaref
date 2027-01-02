using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;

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
internal static partial class QuestionSeedRules
{
    private static string[]? _governorates;
    private static string[] Governorates => _governorates ??= new string[]
    {
        "دمشق", "ريف دمشق", "حلب", "حمص", "حماة", "اللاذقية", "طرطوس",
        "إدلب", "درعا", "السويداء", "القنيطرة", "دير الزور", "الحسكة", "الرقة"
    };

    // ------------------------------------------------------------ shared by every form

    private static QuestionRule[]? _skippedColumns;
    public static QuestionRule[] SkippedColumns => _skippedColumns ??= new QuestionRule[]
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
    private static QuestionRule[]? _campaignFieldColumns;
    public static QuestionRule[] CampaignFieldColumns => _campaignFieldColumns ??= new QuestionRule[]
    {
        FromField("Student.CampaignLeads.Status"),
        FromField("Platform"),
        // other branch: replace the "Platform" line above with this one
        // FromField(SpecialFields.Platform),
    };

    // Every question rule of every form, duplicates included. A question that appears in several forms
    // (same Text) is created once (QuestionSeeder), but each form keeps its own options (OptionSet).
    private static QuestionRule[]? _all;
    public static QuestionRule[] All => _all ??= Join(ImportProgramming, ImportEnglish, WinterMain, WinterSheet9, LegacyProgramming, LegacyEnglish);
}
