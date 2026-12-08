
namespace CRM.AlMohtaref.Application.Interfaces.Common
{
    public interface IGoogleSheetsService
    {
        Task<IList<string>> GetQuestionsAsync(string spreadsheetId, string sheetName, CancellationToken ct = default);

        Task CheckExistAsync(string spreatedSheetId, CancellationToken cancellationToken);

        string GetSpreadsheetId(string url);

        Task<IEnumerable<string>> GetSheetsName(string spreatedSheetId, CancellationToken cancellationToken);

        Task<Dictionary<string, IList<string>>> GetQuestionsBatchAsync(string spreadsheetId, IEnumerable<string> sheetNames, CancellationToken ct = default);
    }
}
