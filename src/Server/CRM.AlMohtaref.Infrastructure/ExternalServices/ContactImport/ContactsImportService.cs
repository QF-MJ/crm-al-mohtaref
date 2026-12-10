using CRM.AlMohtaref.Application.Common.Fields;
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
//
// A sheet stops (nothing imported, LastImportedRow unchanged) when its configuration cannot work:
// unmapped column, no phone column, no platform when the campaign has several platforms...
// A row is never skipped silently: it is rejected with every reason found.
public sealed class ContactsImportService(ISheetRepository sheetRepository, ICampaignRepository campaignRepository,
    IGoogleSheetsService googleSheets, ISheetMappingService mappingService,
    ISheetRowParser rowParser, IContactResolver contactResolver, ICurrentUserService currentUser,
    IUnitOfWork unitOfWork) : IContactsImportService
{
    private const int FirstDataRow = 2; // row 1 = headers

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
            return Fail(job, $"الورقة «{job.Sheet.Name}» غير موجودة في ملف جدول البيانات");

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
            return Fail(job, "لا يوجد عمود مرتبط بحقل رقم الهاتف في هذه الورقة");

        var platformCount = job.Campaign.PlatformCampaigns.Count;

        if (platformCount == 0)
            return Fail(job, "الحملة غير مرتبطة بأي منصة، اربطها بمنصة واحدة على الأقل قبل الاستيراد");

        if (platformCount > 1 && job.Map.PlatformColumnIndex < 0)
            return Fail(job, "الحملة مرتبطة بأكثر من منصة ولا يوجد في الورقة عمود مرتبط بحقل المنصة، لذلك لا يمكن تحديد منصة كل صف. اربط سؤال المنصة بحقل «المنصة»");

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
                var reasons = new List<string>(row.Errors);

                if (row.Phone == null)
                {
                    reasons.Add(row.RawPhone == null
                        ? "رقم الهاتف مفقود"
                        : $"رقم الهاتف «{row.RawPhone}» غير صالح");
                }

                var platform = platforms.Find(row.PlatformText, out var platformError);
                if (platform == null)
                    reasons.Add(platformError!);

                if (!row.HasStudentData)
                    reasons.Add("لا توجد أي بيانات للطفل في هذا الصف (الاسم أو الإجابات الخاصة به)");

                if (reasons.Count > 0)
                {
                    job.Reject(row, string.Join(" | ", reasons));
                    continue;
                }

                var (_, student) = contactResolver.Resolve(row, userId);
                if (student == null)
                {
                    job.Reject(row, "تعذر تحديد الطفل: لولي الأمر أكثر من طفل ولا يوجد اسم الطفل في الصف");
                    continue;
                }

                pending.Add(new PendingLead(job, row, student, platform!));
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
                var name = p.Row.StudentName ?? p.Student.FullName;
                p.Job.Reject(p.Row, string.IsNullOrWhiteSpace(name)
                    ? "الطفل مسجل مسبقاً في هذه الحملة"
                    : $"الطفل «{name}» مسجل مسبقاً في هذه الحملة");
                continue;
            }

            p.Student.AddLead(campaignId, p.Platform.Id, LeadStatus.New);
            ApplyLeadFields(p, campaignId);
            p.Job.Imported++;
        }
    }

    // fields of the lead itself ("Student.CampaignLeads.Status"...): already validated at parse time,
    // written on the lead that was just created (overwrite: the lead only holds its defaults).
    private static void ApplyLeadFields(PendingLead p, Guid campaignId)
    {
        var leadFields = p.Row.Fields.Where(f => f.Binding.EntityType == typeof(CampaignLead)).ToList();
        if (leadFields.Count == 0)
            return;

        var lead = p.Student.CampaignLeads.LastOrDefault(l => l.CampaignId == campaignId)
            ?? throw new InvalidOperationException("Import: the lead just added to the student was not found.");

        foreach (var field in leadFields)
            field.Binding.Apply(lead, field.Value, FieldWriteMode.Overwrite);
    }

    private static SheetImportSummaryDto Fail(SheetJob job, string message)
    {
        return new SheetImportSummaryDto(job.Sheet.Id, job.Sheet.Name, false, message, 0, 0, []);
    }

    private static bool IsBlank(IReadOnlyList<string> cells)
    {
        return cells.All(string.IsNullOrWhiteSpace);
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
        // every name of a group matches a platform whose name is in the same group (whatever its language)
        private static readonly HashSet<string>[] AliasGroups = new[]
        {
            new[] { "facebook", "fb", "meta", "فيسبوك", "فيس بوك", "فيس" },
            new[] { "instagram", "ig", "insta", "انستغرام", "انستقرام", "انستجرام", "انستا" },
            new[] { "tiktok", "tik tok", "تيك توك", "تيكتوك" },
            new[] { "whatsapp", "واتساب", "واتس اب", "واتس" },
            new[] { "google", "غوغل", "جوجل" }
        }
        .Select(g => g.Select(ImportNormalizer.NormalizeName).ToHashSet())
        .ToArray();

        private readonly Dictionary<string, PlatformCampaign> _byName = new();
        private readonly PlatformCampaign? _only;
        private readonly string _names;

        public PlatformLookup(Campaign campaign)
        {
            // exact names first, aliases after: an alias never hides a real platform name
            foreach (var pc in campaign.PlatformCampaigns)
                _byName.TryAdd(ImportNormalizer.NormalizeName(pc.Platform.Name), pc);

            foreach (var pc in campaign.PlatformCampaigns)
            {
                var key = ImportNormalizer.NormalizeName(pc.Platform.Name);

                foreach (var group in AliasGroups.Where(g => g.Contains(key)))
                    foreach (var alias in group)
                        _byName.TryAdd(alias, pc);
            }

            _only = campaign.PlatformCampaigns.Count == 1 ? campaign.PlatformCampaigns.First() : null;
            _names = string.Join("، ", campaign.PlatformCampaigns.Select(pc => pc.Platform.Name));
        }

        public PlatformCampaign? Find(string? text, out string? error)
        {
            error = null;

            if (string.IsNullOrWhiteSpace(text))
            {
                // no platform column, or an empty cell: only a single-platform campaign can decide
                if (_only != null)
                    return _only;

                error = "خانة المنصة فارغة والحملة مرتبطة بأكثر من منصة";
                return null;
            }

            if (_byName.TryGetValue(ImportNormalizer.NormalizeName(text), out var found))
                return found;

            error = $"المنصة «{text}» غير مرتبطة بهذه الحملة (المنصات المرتبطة: {_names})";
            return null;
        }
    }
}