namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

// Headers (row 1) and the new rows of one sheet.
public record SheetData(IReadOnlyList<string> Headers, List<List<string>> Rows);

// Everything read from one spreadsheet with ONE Google request (Error is set when the request failed).
public record SpreadsheetData(Dictionary<string, SheetData> Sheets, string? Error);