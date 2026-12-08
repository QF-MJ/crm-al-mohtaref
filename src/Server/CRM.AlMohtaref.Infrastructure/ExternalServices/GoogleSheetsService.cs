using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Common;
using Google;
using Google.Apis.Auth.OAuth2;
using Google.Apis.Services;
using Google.Apis.Sheets.v4;
using Microsoft.Extensions.Options;
using System.Net;

namespace CRM.AlMohtaref.Infrastructure.ExternalServices;

public class GoogleSheetsService : IGoogleSheetsService
{
    private readonly SheetsService _service;

    public GoogleSheetsService(IOptions<GoogleSheetsSettings> options)
    {
        var settings = options.Value;

        var path = Path.IsPathRooted(settings.CredentialsPath)
            ? settings.CredentialsPath
            : Path.Combine(AppContext.BaseDirectory, settings.CredentialsPath);

        var credential = GoogleCredential
            .FromFile(path)
            .CreateScoped(SheetsService.Scope.SpreadsheetsReadonly);

        _service = new SheetsService(new BaseClientService.Initializer
        {
            HttpClientInitializer = credential,
            ApplicationName = settings.ApplicationName
        });
    }

    public async Task CheckExistAsync(string spreatedSheetId, CancellationToken cancellationToken)
    {
        var request = _service.Spreadsheets.Get(spreatedSheetId);
        request.Fields = "spreadsheetId";

        try
        {
            await request.ExecuteAsync(cancellationToken);
        }
        catch (GoogleApiException ex) when (ex.HttpStatusCode == HttpStatusCode.NotFound)
        {
            throw new NotFoundException("ملف Google Sheets غير موجود");
        }
        catch (GoogleApiException ex) when (ex.HttpStatusCode == HttpStatusCode.Forbidden)
        {
            throw new ForbiddenException("لا توجد صلاحية للوصول إلى الملف. تأكد من مشاركته مع بريد حساب الخدمة (Service Account)");
        }
        catch (GoogleApiException ex) when (ex.HttpStatusCode == HttpStatusCode.BadRequest)
        {
            throw new ArgumentException(
                "تعذّر فتح الملف. تأكد أن الرابط صحيح",
                nameof(spreatedSheetId), ex);
        }
    }

    public async Task<IList<string>> GetQuestionsAsync(string spreadsheetId, string sheetName, CancellationToken ct = default)
    {
        var range = $"'{sheetName}'!1:1";

        var response = await _service.Spreadsheets.Values
            .Get(spreadsheetId, range)
            .ExecuteAsync(ct);

        return response.Values?.FirstOrDefault()?
            .Select(x => x?.ToString() ?? string.Empty)
            .ToList()
            ?? new List<string>();
    }

    public Task<Dictionary<string, IList<string>>> GetQuestionsBatchAsync(string spreadsheetId, IEnumerable<string> sheetNames, CancellationToken ct = default)
    {
        throw new NotImplementedException();
    }

    public Task<IEnumerable<string>> GetSheetsName(string spreatedSheetId, CancellationToken cancellationToken)
    {
        throw new NotImplementedException();
    }

    public string GetSpreadsheetId(string url)
    {
        return new Uri(url).AbsolutePath
            .Split("/d/")[1]
            .Split('/')[0];
    }
}