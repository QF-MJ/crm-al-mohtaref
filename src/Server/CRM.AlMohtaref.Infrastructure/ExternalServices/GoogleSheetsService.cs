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

    public async Task<Dictionary<string, IList<string>>> GetQuestionsBatchAsync(string spreadsheetId, IList<string> sheetNames, CancellationToken ct = default)
    {
        var result = new Dictionary<string, IList<string>>();

        var request = _service.Spreadsheets.Values.BatchGet(spreadsheetId);
        request.Ranges = sheetNames.Select(name => $"'{name}'!1:1").ToList();

        try
        {
            var response = await request.ExecuteAsync(ct);

            if (response.ValueRanges == null)
                return result;

            for (int i = 0; i < sheetNames.Count(); i++)
            {
                var sheetName = sheetNames[i];
                var valueRange = response.ValueRanges.ElementAtOrDefault(i);

                var questions = valueRange?.Values?.FirstOrDefault()?
                    .Select(x => x?.ToString() ?? string.Empty)
                    .ToList()
                    ?? new List<string>();

                result[sheetName] = questions;
            }

            return result;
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
            throw new ArgumentException("تعذّر جلب البيانات. تأكد من صحة رابط الملف وأسماء الشيتات", nameof(spreadsheetId), ex);
        }
    }

    public async Task<IEnumerable<string>?> GetSheetNames(string spreatedSheetId, CancellationToken cancellationToken)
    {
        var request = _service.Spreadsheets.Get(spreatedSheetId);
        request.Fields = "sheets.properties.title";

        try
        {
            var spreadsheet = await request.ExecuteAsync(cancellationToken);

            return spreadsheet.Sheets?
                .Where(s => !string.IsNullOrWhiteSpace(s.Properties?.Title))
                .Select(s => s.Properties.Title!)
                .ToList();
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
            throw new ArgumentException("تعذّر فتح الملف. تأكد أن الرابط صحيح", nameof(spreatedSheetId), ex);
        }
    }


    public string GetSpreadsheetId(string url)
    {
        return new Uri(url).AbsolutePath
            .Split("/d/")[1]
            .Split('/')[0];
    }
}