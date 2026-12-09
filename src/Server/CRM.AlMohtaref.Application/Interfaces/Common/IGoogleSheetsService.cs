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

        // spreadsheetId -> sheetName -> rows (from StartRow down to the last row with data), one Google request per spreadsheet
        Task<Dictionary<string, Dictionary<string, List<List<string>>>>> GetRowsBatchAsync(Dictionary<string, List<SheetReadRequest>> requestsBySpreadsheet, CancellationToken cancellationToken = default);

        // sheet names + number of rows (rows of column A) for each spreadsheet
        Task<Dictionary<string, List<RemoteSheetInfo>>> GetSheetsInfoBatchAsync(IEnumerable<string> spreadsheetIds, CancellationToken ct = default);

        // Headers + new rows of every requested sheet. ONE Google request per spreadsheet (spreadsheets are read in parallel).
        // A failing spreadsheet does not throw: its Error is filled instead.
        Task<Dictionary<string, SpreadsheetData>> GetSheetsDataAsync(Dictionary<string, List<SheetReadRequest>> requestsBySpreadsheet, CancellationToken ct = default);
    }
}