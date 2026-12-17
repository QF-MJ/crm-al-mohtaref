namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;

internal sealed record SheetRule(string CampaignTitle, string SheetName);

internal static class SheetSeedRules
{
    // The tabs of the Winter spreadsheet that hold the Meta lead form (their columns are the questions, see
    // QuestionSheetSeedRules). The other tabs of the file (تثبيت، طلاب الجلسات التعويضية، المستوى الثاني،
    // بيع كورس البرمجة، تحليل البيانات، متابعة بيعية) are follow-up tabs with customer data: no Sheet for them.
    // Names are the tab names exactly as exported. Excel cuts a tab name at 31 characters, so if the Google tab
    // "Winter Programming 2026 - Highe..." is longer, fix that one string.
    public static readonly SheetRule[] Sheets =
    {
        new("برمجة_2026_09_30", "AD Leads"),
        new("برمجة_2026_09_30", "Winter Programming 2026 - Highe"),
        new("برمجة_2026_09_30", "Sheet9"),
    };
}
