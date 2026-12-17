using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Interfaces.Services;
using Google;
using Google.Apis.Auth.OAuth2;
using Google.Apis.Services;
using Google.Apis.Sheets.v4;
using Microsoft.Extensions.Options;
using System.Net;

namespace CRM.AlMohtaref.Infrastructure.Services.ExternalServices;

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

        // All the sheets of a spreadsheet are read with ONE BatchGet: for every sheet the header row and the rows from StartRow.
    // Different spreadsheets cannot share a request (Google limitation), so they are read in parallel.
    public async Task<Dictionary<string, SpreadsheetData>> GetSheetsDataAsync(Dictionary<string, List<IGoogleSheetsService.SheetReadRequest>> requestsBySpreadsheet,
        CancellationToken ct = default)
    {
        var tasks = requestsBySpreadsheet
            .Where(p => p.Value.Count > 0)
            .Select(async p => (Id: p.Key, Data: await ReadSpreadsheetAsync(p.Key, p.Value, ct)));

        var results = await Task.WhenAll(tasks);

        return results.ToDictionary(r => r.Id, r => r.Data);
    }


    private async Task<SpreadsheetData> ReadSpreadsheetAsync(string spreadsheetId, List<IGoogleSheetsService.SheetReadRequest> requests,
        CancellationToken ct)
    {
        try
        {
            var metadataRequest = _service.Spreadsheets.Get(spreadsheetId);
            metadataRequest.Fields ="sheets(properties(title,gridProperties(rowCount,columnCount)))";

            var metadata = await metadataRequest.ExecuteAsync(ct);

            var sheetProperties = metadata.Sheets?
                .Where(s => !string.IsNullOrWhiteSpace(s.Properties?.Title))
                .ToDictionary(
                    s => s.Properties!.Title!,
                    s => s.Properties!.GridProperties,
                    StringComparer.OrdinalIgnoreCase)
                ?? new Dictionary<string, Google.Apis.Sheets.v4.Data.GridProperties>(
                    StringComparer.OrdinalIgnoreCase);

            var ranges = new List<string>();

            var rangeIndexes = new List<(string SheetName, int HeaderIndex, int? DataIndex)>();

            foreach (var sheet in requests)
            {
                if (!sheetProperties.TryGetValue(sheet.SheetName, out var grid))
                {
                    throw new InvalidOperationException($"ورقة العمل '{sheet.SheetName}' غير موجودة في الملف");
                }

                var rowCount = grid?.RowCount ?? 0;
                var columnCount = grid?.ColumnCount ?? 0;

                var headerIndex = ranges.Count;

                ranges.Add($"{QuoteSheetName(sheet.SheetName)}!1:1");

                int? dataIndex = null;

                if (sheet.StartRow <= rowCount && columnCount > 0)
                {
                    var lastColumn = GetColumnName(columnCount);

                    dataIndex = ranges.Count;

                    ranges.Add($"{QuoteSheetName(sheet.SheetName)}!" +
                        $"A{sheet.StartRow}:{lastColumn}{rowCount}");
                }

                rangeIndexes.Add((
                    sheet.SheetName,
                    headerIndex,
                    dataIndex
                ));
            }

            var batchRequest = _service.Spreadsheets.Values.BatchGet(
                spreadsheetId);

            batchRequest.Ranges = ranges;

            var response = await batchRequest.ExecuteAsync(ct);

            var sheets = new Dictionary<string, SheetData>();

            foreach (var item in rangeIndexes)
            {
                var headers = response.ValueRanges?
                    .ElementAtOrDefault(item.HeaderIndex)?
                    .Values?
                    .FirstOrDefault()?
                    .Select(x => x?.ToString() ?? string.Empty)
                    .ToList()
                    ?? new List<string>();

                var rows = item.DataIndex.HasValue
                    ? response.ValueRanges?
                        .ElementAtOrDefault(item.DataIndex.Value)?
                        .Values?
                        .Select(row => row
                            .Select(x => x?.ToString() ?? string.Empty)
                            .ToList())
                        .ToList()
                        ?? new List<List<string>>()
                    : new List<List<string>>();

                sheets[item.SheetName] = new SheetData(
                    headers,
                    rows);
            }

            return new SpreadsheetData(sheets, null);
        }
        catch (GoogleApiException ex)
        {
            return new SpreadsheetData(new Dictionary<string, SheetData>(), TranslateGoogleException(ex, spreadsheetId).Message);
        }
    }


    private static string GetColumnName(int columnNumber)
    {
        var columnName = string.Empty;

        while (columnNumber > 0)
        {
            columnNumber--;

            columnName =
                (char)('A' + columnNumber % 26) + columnName;

            columnNumber /= 26;
        }

        return columnName;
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
            HttpStatusCode.BadRequest => new ArgumentException("تعذّر جلب البيانات. تأكد من صحة رابط الملف وأسماء الشيتات", ex),
            _ => ex
        };
    }
}