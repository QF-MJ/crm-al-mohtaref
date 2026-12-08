
namespace CRM.AlMohtaref.Application.Interfaces.Common
{
    public interface IGoogleSheetsService
    {
         Task<IList<string>> GetQuestionsAsync(string spreadsheetId, string sheetName, CancellationToken ct = default);

        Task CheckExistAsync(string spreatedSheetId, CancellationToken cancellationToken);

        string GetSpreatedSheetId(string url);
    }
}
