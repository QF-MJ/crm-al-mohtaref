using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

namespace CRM.AlMohtaref.Application.Interfaces.Services;

public interface IGoogleSheetsService
{
    Task CheckExistAsync(string spreatedSheetId, CancellationToken cancellationToken);

    string GetSpreadsheetId(string url);

    Task<IEnumerable<string>?> GetSheetNames(string spreatedSheetId, CancellationToken cancellationToken);

    Task<Dictionary<string, IList<string>>> GetQuestionsBatchAsync(string spreadsheetId, IList<string> sheetNames, CancellationToken ct = default);

    public record SheetReadRequest(string SheetName, int StartRow);

    Task<Dictionary<string, SpreadsheetData>> GetSheetsDataAsync(Dictionary<string, List<SheetReadRequest>> requestsBySpreadsheet, CancellationToken ct = default);
}