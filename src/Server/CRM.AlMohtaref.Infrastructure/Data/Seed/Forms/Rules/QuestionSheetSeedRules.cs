namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;

// A form = the questions (columns) of every Sheet whose name matches SheetName.
// Matches: the sheet is called exactly SheetName, or "SheetName - <anything>" (the old "نموذج برمجة - <campaign>" names).
internal sealed record SheetFormRule(string SheetName, QuestionRule[] Questions)
{
    public bool Matches(string sheetName)
    {
        return string.Equals(sheetName, SheetName, StringComparison.OrdinalIgnoreCase)
               || sheetName.StartsWith(SheetName + " - ", StringComparison.OrdinalIgnoreCase);
    }
}

internal static class QuestionSheetSeedRules
{
    public static readonly SheetFormRule[] Forms =
    {
        // the tabs of google_sheets_import_test.xlsx (a Sheet is created from each tab of the campaign's spreadsheet)
        new("Programming_Leads", QuestionSeedRules.ImportProgramming),
        new("English_Leads", QuestionSeedRules.ImportEnglish),

        // tabs of the Winter spreadsheet (see SheetSeedRules)
        new("AD Leads", QuestionSeedRules.WinterAdLeads),
        new("Winter Programming 2026 - Highe", QuestionSeedRules.WinterMain),
        new("Sheet9", QuestionSeedRules.WinterSheet9),

        // previous forms, unchanged
        new("نموذج برمجة", QuestionSeedRules.LegacyProgramming),
        new("نموذج إنجليزي", QuestionSeedRules.LegacyEnglish),
    };
}
