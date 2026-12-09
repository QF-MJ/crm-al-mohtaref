using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Infrastructure.ExternalServices.ContactImport;

// DB 1: mappings of all sheets | Google: 1 request per spreadsheet | DB 2: existing contacts |
// DB 3: existing leads | DB 4: one SaveChanges. Everything in between is in memory.
public sealed class ContactsImportService(ISheetRepository sheetRepository, ICampaignRepository campaignRepository,
    IGoogleSheetsService googleSheets, ISheetMappingService mappingService,
    ISheetRowParser rowParser, IContactResolver contactResolver, ICurrentUserService currentUser,
    IUnitOfWork unitOfWork) : IContactsImportService
{
    private const int FirstDataRow = 2; // row 1 = headers

    private static readonly Dictionary<string, string> PlatformAliases = new()
    {
        [ImportNormalizer.NormalizeName("fb")] = ImportNormalizer.NormalizeName("facebook"),
        [ImportNormalizer.NormalizeName("ig")] = ImportNormalizer.NormalizeName("instagram")
    };

    public async Task<List<SheetImportSummaryDto>> ImportAsync(IReadOnlyCollection<Campaign> campaigns, ContactMatchMode matchMode, CancellationToken ct)
    {
        var results = new List<SheetImportSummaryDto>();

        var jobs = campaigns
            .SelectMany(c => c.Sheets.Select(s => new SheetJob(c, s)))
            .ToList();

        if (jobs.Count == 0)
            return results;

        var mappings = await sheetRepository.GetMappingsBySheetIdsAsync(jobs.Select(j => j.Sheet.Id), ct);

        var requests = jobs
            .GroupBy(j => j.Campaign.SpreadsheetId!)
            .ToDictionary(
                g => g.Key,
                g => g.Select(j => new IGoogleSheetsService.SheetReadRequest(j.Sheet.Name, j.StartRow)).ToList());

        var data = await googleSheets.GetSheetsDataAsync(requests, ct);

        var active = new List<SheetJob>();
        foreach (var job in jobs)
        {
            var failure = Prepare(job, data, mappings);

            if (failure != null)
                results.Add(failure);

            else if (job.RowsRead > 0)
                active.Add(job);
        }

        if (active.Count == 0)
            return results;

        await contactResolver.LoadAsync(active.SelectMany(j => j.Rows).ToList(), matchMode, ct);

        var pending = ResolveRows(active);
        await CreateLeadsAsync(active, pending, ct);

        foreach (var job in active)
            job.Sheet.UpdateLastImportedRow(job.StartRow + job.RowsRead - 1);

        await unitOfWork.SaveChangesAsync(ct);

        results.AddRange(active.Select(j => new SheetImportSummaryDto(
            j.Sheet.Id, j.Sheet.Name, true, null, j.Imported, j.Errors.Count, j.Errors)));

        return results;
    }

    // reads + maps + parses one sheet. Returns a failure summary, or null when the sheet is ready (or has no new rows).
    private SheetImportSummaryDto? Prepare(SheetJob job, Dictionary<string, SpreadsheetData> data,
        Dictionary<Guid, List<QuestionMappingDto>> mappings)
    {
        if (!data.TryGetValue(job.Campaign.SpreadsheetId!, out var spreadsheet))
            return Fail(job, "تعذر قراءة ملف جدول البيانات");

        if (spreadsheet.Error != null)
            return Fail(job, spreadsheet.Error);

        if (!spreadsheet.Sheets.TryGetValue(job.Sheet.Name, out var sheetData))
            return Fail(job, "الورقة غير موجودة في ملف جدول البيانات");

        if (sheetData.Rows.Count == 0)
            return null;

        if (!mappings.TryGetValue(job.Sheet.Id, out var questions) || questions.Count == 0)
            return Fail(job, "لا توجد أسئلة مهيأة لهذه الورقة");

        try
        {
            job.Map = mappingService.Build(sheetData.Headers, questions);
        }
        catch (InvalidOperationException ex)
        {
            return Fail(job, ex.Message);
        }

        if (!job.Map.HasPhone)
            return Fail(job, "لا يوجد عمود مطابق لحقل رقم الهاتف في هذه الورقة");

        job.RowsRead = sheetData.Rows.Count;

        for (var i = 0; i < sheetData.Rows.Count; i++)
        {
            var cells = sheetData.Rows[i];
            if (!IsBlank(cells))
                job.Rows.Add(rowParser.Parse(job.Map, cells, job.StartRow + i));
        }

        return null;
    }

    // validation first, Resolve last: a rejected row never creates contacts or students
    private List<PendingLead> ResolveRows(List<SheetJob> jobs)
    {
        var pending = new List<PendingLead>();
        var platformCache = new Dictionary<Guid, PlatformLookup>();
        var userId = currentUser.UserId;

        foreach (var job in jobs)
        {
            if (!platformCache.TryGetValue(job.Campaign.Id, out var platforms))
                platformCache[job.Campaign.Id] = platforms = new PlatformLookup(job.Campaign);

            foreach (var row in job.Rows)
            {
                if (row.Phone == null)
                {
                    job.Reject(row, "رقم الهاتف غير صالح أو مفقود");
                    continue;
                }

                var platform = platforms.Find(row.PlatformText);
                if (platform == null)
                {
                    job.Reject(row, "تعذر تحديد المنصة لهذا الصف");
                    continue;
                }

                if (!row.HasStudentData)
                {
                    job.Reject(row, "لا توجد بيانات للطفل في هذا الصف");
                    continue;
                }

                var (_, student) = contactResolver.Resolve(row, userId);
                if (student == null)
                {
                    job.Reject(row, "تعذر تحديد الطفل (يوجد أكثر من طفل لولي الأمر ولا يوجد اسم في الصف)");
                    continue;
                }

                pending.Add(new PendingLead(job, row, student, platform));
            }
        }

        return pending;
    }

    private async Task CreateLeadsAsync(List<SheetJob> jobs, List<PendingLead> pending, CancellationToken ct)
    {
        var existingStudentIds = pending
            .Where(p => p.Student.Id != Guid.Empty)
            .Select(p => p.Student.Id)
            .Distinct()
            .ToList();

        var existing = existingStudentIds.Count == 0
            ? new HashSet<(Guid CampaignId, Guid StudentId)>()
            : await campaignRepository.GetExistingLeadKeysAsync(
                jobs.Select(j => j.Campaign.Id).Distinct().ToList(), existingStudentIds, ct);

        // students are compared by reference: a new student has no Id yet
        var seen = new HashSet<(Guid, Student)>();

        foreach (var p in pending)
        {
            var campaignId = p.Job.Campaign.Id;

            var duplicate = !seen.Add((campaignId, p.Student))
                || (p.Student.Id != Guid.Empty && existing.Contains((campaignId, p.Student.Id)));

            if (duplicate)
            {
                p.Job.Reject(p.Row, "الطفل مسجل مسبقًا في هذه الحملة");
                continue;
            }

            p.Student.AddLead(campaignId, p.Platform.Id, LeadStatus.New);
            p.Job.Imported++;
        }
    }

    private static SheetImportSummaryDto Fail(SheetJob job, string message)
    {
        return new SheetImportSummaryDto(job.Sheet.Id, job.Sheet.Name, false, message, 0, 0, []);
    }

    private static bool IsBlank(IReadOnlyList<string> cells)
    {
        foreach (var cell in cells)
        {
            if (!string.IsNullOrWhiteSpace(cell))
                return false;
        }

        return true;
    }

    private sealed class SheetJob(Campaign campaign, Sheet sheet)
    {
        public Campaign Campaign { get; } = campaign;

        public Sheet Sheet { get; } = sheet;

        public int StartRow { get; } = Math.Max(FirstDataRow, sheet.LastImportedRow + 1);

        public int RowsRead { get; set; }

        public SheetMap Map { get; set; } = null!;

        public List<ParsedRow> Rows { get; } = new();

        public List<ImportContactErrorDto> Errors { get; } = new();

        public int Imported { get; set; }

        public void Reject(ParsedRow row, string message)
        {
            Errors.Add(new ImportContactErrorDto(row.RowNumber, row.RawPhone ?? row.ContactName, message));
        }
    }

    private sealed record PendingLead(SheetJob Job, ParsedRow Row, Student Student, PlatformCampaign Platform);

    // platform text of a row ("fb", "Instagram"...) -> the PlatformCampaign of the campaign
    private sealed class PlatformLookup
    {
        private readonly Dictionary<string, PlatformCampaign> _byName = new();
        private readonly PlatformCampaign? _only;

        public PlatformLookup(Campaign campaign)
        {
            foreach (var pc in campaign.PlatformCampaigns)
                _byName.TryAdd(ImportNormalizer.NormalizeName(pc.Platform.Name), pc);

            _only = campaign.PlatformCampaigns.Count == 1 ? campaign.PlatformCampaigns.First() : null;
        }

        public PlatformCampaign? Find(string? text)
        {
            if (!string.IsNullOrWhiteSpace(text))
            {
                var key = ImportNormalizer.NormalizeName(text);

                if (_byName.TryGetValue(key, out var found))
                    return found;

                if (PlatformAliases.TryGetValue(key, out var alias) && _byName.TryGetValue(alias, out found))
                    return found;
            }

            // a single platform: no ambiguity
            return _only;
        }
    }
}