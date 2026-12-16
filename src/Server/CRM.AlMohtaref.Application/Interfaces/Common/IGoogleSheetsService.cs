using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

namespace CRM.AlMohtaref.Application.Interfaces.Common
{
    public interface IGoogleSheetsService
    {
        Task CheckExistAsync(string spreatedSheetId, CancellationToken cancellationToken);

        string GetSpreadsheetId(string url);

        Task<IEnumerable<string>?> GetSheetNames(string spreatedSheetId, CancellationToken cancellationToken);

        Task<Dictionary<string, IList<string>>> GetQuestionsBatchAsync(string spreadsheetId, IList<string> sheetNames, CancellationToken ct = default);

        public record SheetReadRequest(string SheetName, int StartRow);

        // Headers + new rows of every requested sheet. ONE Google request per spreadsheet (spreadsheets are read in parallel).
        // A failing spreadsheet does not throw: its Error is filled instead.
        Task<Dictionary<string, SpreadsheetData>> GetSheetsDataAsync(Dictionary<string, List<SheetReadRequest>> requestsBySpreadsheet, CancellationToken ct = default);
    }
}