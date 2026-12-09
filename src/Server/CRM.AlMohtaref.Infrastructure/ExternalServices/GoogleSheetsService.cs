using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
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
        request.Ranges = sheetNames.Select(name => $"{QuoteSheetName(name)}!1:1").ToList();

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
        catch (GoogleApiException ex)
        {
            throw TranslateGoogleException(ex, spreadsheetId);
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
        catch (GoogleApiException ex)
        {
            throw TranslateGoogleException(ex, spreatedSheetId);
        }
    }

    // One Google request per spreadsheet: all the requested sheets are read together, from StartRow to the last row with data.
    public async Task<Dictionary<string, Dictionary<string, List<List<string>>>>> GetRowsBatchAsync(
        Dictionary<string, List<IGoogleSheetsService.SheetReadRequest>> requestsBySpreadsheet,
        CancellationToken cancellationToken = default)
    {
        var result = new Dictionary<string, Dictionary<string, List<List<string>>>>();

        foreach (var (spreadsheetId, requests) in requestsBySpreadsheet)
        {
            var sheets = new Dictionary<string, List<List<string>>>();
            result[spreadsheetId] = sheets;

            if (requests.Count == 0)
                continue;

            var request = _service.Spreadsheets.Values.BatchGet(spreadsheetId);
            request.Ranges = requests
                .Select(r => $"{QuoteSheetName(r.SheetName)}!A{r.StartRow}:ZZ")
                .ToList();

            try
            {
                var response = await request.ExecuteAsync(cancellationToken);

                for (var i = 0; i < requests.Count; i++)
                {
                    var values = response.ValueRanges?.ElementAtOrDefault(i)?.Values;

                    sheets[requests[i].SheetName] = values == null
                        ? new List<List<string>>()
                        : values.Select(row => row.Select(x => x?.ToString() ?? string.Empty).ToList()).ToList();
                }
            }
            catch (GoogleApiException ex)
            {
                throw TranslateGoogleException(ex, spreadsheetId);
            }
        }

        return result;
    }

    // Row count = number of rows in column A (trailing empty rows are not counted by the API).
    public async Task<Dictionary<string, List<RemoteSheetInfo>>> GetSheetsInfoBatchAsync(IEnumerable<string> spreadsheetIds, CancellationToken ct = default)
    {
        var result = new Dictionary<string, List<RemoteSheetInfo>>();

        foreach (var spreadsheetId in spreadsheetIds.Distinct())
        {
            try
            {
                var metaRequest = _service.Spreadsheets.Get(spreadsheetId);
                metaRequest.Fields = "sheets.properties.title";
                var meta = await metaRequest.ExecuteAsync(ct);

                var names = meta.Sheets?
                    .Select(s => s.Properties?.Title)
                    .Where(t => !string.IsNullOrWhiteSpace(t))
                    .Select(t => t!)
                    .ToList() ?? new List<string>();

                if (names.Count == 0)
                {
                    result[spreadsheetId] = new List<RemoteSheetInfo>();
                    continue;
                }

                var request = _service.Spreadsheets.Values.BatchGet(spreadsheetId);
                request.Ranges = names.Select(n => $"{QuoteSheetName(n)}!A:A").ToList();
                var response = await request.ExecuteAsync(ct);

                var infos = new List<RemoteSheetInfo>();
                for (var i = 0; i < names.Count; i++)
                {
                    var rowCount = response.ValueRanges?.ElementAtOrDefault(i)?.Values?.Count ?? 0;
                    infos.Add(new RemoteSheetInfo(names[i], rowCount));
                }

                result[spreadsheetId] = infos;
            }
            catch (GoogleApiException)
            {
                // unreachable spreadsheet: left out, the handler reports it as a campaign error
            }
        }

        return result;
    }

        // All the sheets of a spreadsheet are read with ONE BatchGet: for every sheet the header row and the rows from StartRow.
    // Different spreadsheets cannot share a request (Google limitation), so they are read in parallel.
    public async Task<Dictionary<string, SpreadsheetData>> GetSheetsDataAsync(
        Dictionary<string, List<IGoogleSheetsService.SheetReadRequest>> requestsBySpreadsheet,
        CancellationToken ct = default)
    {
        var tasks = requestsBySpreadsheet
            .Where(p => p.Value.Count > 0)
            .Select(async p => (Id: p.Key, Data: await ReadSpreadsheetAsync(p.Key, p.Value, ct)));

        var results = await Task.WhenAll(tasks);

        return results.ToDictionary(r => r.Id, r => r.Data);
    }

    private async Task<SpreadsheetData> ReadSpreadsheetAsync(
        string spreadsheetId,
        List<IGoogleSheetsService.SheetReadRequest> requests,
        CancellationToken ct)
    {
        var request = _service.Spreadsheets.Values.BatchGet(spreadsheetId);
        request.Ranges = requests
            .SelectMany(r => new[]
            {
                $"{QuoteSheetName(r.SheetName)}!1:1",
                $"{QuoteSheetName(r.SheetName)}!A{r.StartRow}:ZZ"
            })
            .ToList();

        try
        {
            var response = await request.ExecuteAsync(ct);
            var sheets = new Dictionary<string, SheetData>();

            for (var i = 0; i < requests.Count; i++)
            {
                var headers = response.ValueRanges?.ElementAtOrDefault(i * 2)?.Values?.FirstOrDefault()?
                    .Select(x => x?.ToString() ?? string.Empty).ToList() ?? new List<string>();

                var rows = response.ValueRanges?.ElementAtOrDefault(i * 2 + 1)?.Values?
                    .Select(row => row.Select(x => x?.ToString() ?? string.Empty).ToList()).ToList()
                    ?? new List<List<string>>();

                sheets[requests[i].SheetName] = new SheetData(headers, rows);
            }

            return new SpreadsheetData(sheets, null);
        }
        catch (GoogleApiException ex)
        {
            return new SpreadsheetData(new Dictionary<string, SheetData>(), TranslateGoogleException(ex, spreadsheetId).Message);
        }
    }
    public string GetSpreadsheetId(string url)
    {
        return new Uri(url).AbsolutePath
            .Split("/d/")[1]
            .Split('/')[0];
    }

    private static string QuoteSheetName(string name) => $"'{name.Replace("'", "''")}'";

    private static Exception TranslateGoogleException(GoogleApiException ex, string spreadsheetId)
    {
        return ex.HttpStatusCode switch
        {
            HttpStatusCode.NotFound => new NotFoundException("ملف Google Sheets غير موجود"),
            HttpStatusCode.Forbidden => new ForbiddenException("لا توجد صلاحية للوصول إلى الملف. تأكد من مشاركته مع بريد حساب الخدمة (Service Account)"),
            HttpStatusCode.BadRequest => new ArgumentException("تعذّر جلب البيانات. تأكد من صحة رابط الملف وأسماء الشيتات", nameof(spreadsheetId), ex),
            _ => ex
        };
    }
}