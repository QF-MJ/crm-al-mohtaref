
namespace CRM.AlMohtaref.Application.Interfaces.Common
{
    public interface IGoogleSheetsService
    {
        Task CheckExistAsync(string spreatedSheetId, CancellationToken cancellationToken);

        string GetSpreadsheetId(string url);

        Task<IEnumerable<string>?> GetSheetNames(string spreatedSheetId, CancellationToken cancellationToken);

        Task<Dictionary<string, IList<string>>> GetQuestionsBatchAsync(string spreadsheetId, IList<string> sheetNames, CancellationToken ct = default);
    }
}
