using CRM.AlMohtaref.Application.Common.Fields;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Domain.Entities.Students;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Infrastructure.Services.ExternalServices.ContactImport;

// DB 1: mappings of all sheets | Google: 1 request per spreadsheet | DB 2: existing contacts |
// DB 3: existing leads | DB 4: one SaveChanges. Everything in between is in memory.
//
// A sheet stops (nothing imported, LastImportedRow unchanged) only when its configuration cannot work:
// unmapped column, no phone / parent name / child name column.
// Every other non-blank row ends in exactly ONE state:
//   failed               phone empty or invalid, parent name empty, child name empty  (RowErrors, with the row number)
//   duplicate            the same parent phone already has a child with the same name in the SAME campaign
//                        (DuplicateCount only; the same child name under another parent is NOT a duplicate)
//   imported             created with no warning
//   imported + warnings  created, with one or more warnings (Warnings: studentId + message)
// The platform is optional: no platform text = the lead is linked to the campaign only.
public sealed class ContactsImportService(ISheetRepository sheetRepository, ICampaignRepository campaignRepository,
    IContactRepository contactRepository,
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

        var registered = await LoadRegisteredPhonesAsync(active, ct);
        var pending = ResolveRows(active, registered);
        await CreateLeadsAsync(active, pending, ct);

        foreach (var job in active)
            job.Sheet.UpdateLastImportedRow(job.StartRow + job.RowsRead - 1);

        await unitOfWork.SaveChangesAsync(ct);

        // after the save: the ids of the new students exist now
        results.AddRange(active.Select(ToSummary));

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

        // mandatory data: without these columns every row would fail, so the sheet stops with ONE clear message
        if (!job.Map.HasPhone)
            return Fail(job, "لا يوجد عمود مرتبط بحقل رقم الهاتف في هذه الورقة");

        if (!job.Map.Columns.Any(c => c.Kind == ColumnKind.ContactName))
            return Fail(job, "لا يوجد عمود مرتبط بحقل اسم ولي الأمر في هذه الورقة");

        if (!job.Map.Columns.Any(c => c.Kind == ColumnKind.StudentName))
            return Fail(job, "لا يوجد عمود مرتبط بحقل اسم الطفل في هذه الورقة");

        job.RowsRead = sheetData.Rows.Count;

        for (var i = 0; i < sheetData.Rows.Count; i++)
        {
            var cells = sheetData.Rows[i];
            if (!IsBlank(cells))
                job.Rows.Add(rowParser.Parse(job.Map, cells, job.StartRow + i));
        }

        return null;
    }

    // (campaign, parent phone, child name) triples that are already registered in that campaign.
    // The child name is compared INSIDE ONE PARENT only: two different parents may each have "Mohammed".
    // Two children of the same parent with different names are two different registrations.
    private async Task<HashSet<(Guid CampaignId, string Phone, string Child)>> LoadRegisteredPhonesAsync(List<SheetJob> jobs, CancellationToken ct)
    {
        var registered = new HashSet<(Guid CampaignId, string Phone, string Child)>();

        var phones = jobs
            .SelectMany(j => j.Rows)
            .Where(r => r.Phone != null)
            .Select(r => r.Phone!)
            .Distinct()
            .ToList();

        if (phones.Count == 0)
            return registered;

        var contacts = await contactRepository.GetMatchingAsync(phones, Array.Empty<string>(), ct);

        var studentIds = contacts
            .SelectMany(c => c.Students)
            .Where(s => s.Id != Guid.Empty)
            .Select(s => s.Id)
            .Distinct()
            .ToList();

        if (studentIds.Count == 0)
            return registered;

        var campaignIds = jobs.Select(j => j.Campaign.Id).Distinct().ToList();
        var leads = await campaignRepository.GetExistingLeadKeysAsync(campaignIds, studentIds, ct);

        foreach (var contact in contacts)
        {
            foreach (var campaignId in campaignIds)
            {
                foreach (var student in contact.Students.Where(s => leads.Contains((campaignId, s.Id))))
                    registered.Add((campaignId, contact.PhoneNumber, ImportNormalizer.NormalizeName(student.FullName)));
            }
        }

        return registered;
    }

    // validation first, Resolve last: a failed or duplicate row never creates contacts or students
    private List<PendingLead> ResolveRows(List<SheetJob> jobs, HashSet<(Guid CampaignId, string Phone, string Child)> registered)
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
                // 1) failed: the mandatory data is missing
                var reasons = new List<string>();

                if (row.Phone == null)
                {
                    reasons.Add(row.RawPhone == null
                        ? "رقم الهاتف فارغ"
                        : $"رقم الهاتف «{row.RawPhone}» غير صالح");
                }

                if (row.ContactName == null)
                    reasons.Add("اسم ولي الأمر فارغ");

                if (row.StudentName == null)
                    reasons.Add("اسم الطفل فارغ");

                if (reasons.Count > 0)
                {
                    job.Reject(row, string.Join(" | ", reasons));
                    continue;
                }

                // 2) duplicate: the SAME parent (phone) already has a child with this name in this campaign
                var key = (job.Campaign.Id, row.Phone!, ImportNormalizer.NormalizeName(row.StudentName));
                if (registered.Contains(key))
                {
                    job.Duplicates++;
                    continue;
                }

                // 3) warnings: optional data problems, the row is imported anyway
                var warnings = new List<string>(row.Warnings);

                PlatformCampaign? platform = null;
                if (!string.IsNullOrWhiteSpace(row.PlatformText))
                {
                    platform = platforms.Find(row.PlatformText);
                    if (platform == null)
                        warnings.Add(platforms.NotFoundMessage(row.PlatformText));
                }

                var (_, student) = contactResolver.Resolve(row, userId);
                if (student == null)
                {
                    job.Reject(row, "تعذر تحديد الطفل: لولي الأمر أكثر من طفل ولا يوجد اسم الطفل في الصف");
                    continue;
                }

                registered.Add(key); // the next row with the same parent phone + child name in this campaign is a duplicate
                pending.Add(new PendingLead(job, row, student, platform, warnings));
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

            // safety net: the same student is never registered twice in a campaign (re-import is idempotent)
            var duplicate = !seen.Add((campaignId, p.Student))
                || p.Student.Id != Guid.Empty && existing.Contains((campaignId, p.Student.Id));

            if (duplicate)
            {
                p.Job.Duplicates++;
                continue;
            }

            p.Student.AddLead(campaignId, p.Platform?.Id, LeadStatus.New);
            ApplyLeadFields(p, campaignId);

            if (p.Warnings.Count == 0)
            {
                p.Job.Imported++;
                continue;
            }

            p.Job.ImportedWithWarnings++;
            foreach (var message in p.Warnings)
                p.Job.Warnings.Add(new PendingWarning(p.Student, message));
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

    private static SheetImportSummaryDto ToSummary(SheetJob j)
    {
        return new SheetImportSummaryDto(
            j.Sheet.Id,
            j.Sheet.Name,
            true,
            null,
            j.Rows.Count,
            j.Imported,
            j.ImportedWithWarnings,
            j.Duplicates,
            j.Errors.Count,
            j.Warnings.Select(w => new ImportWarningDto(w.Student.Id, w.Message)).ToList(),
            j.Errors
        );
    }

    private static SheetImportSummaryDto Fail(SheetJob job, string message)
    {
        return new SheetImportSummaryDto(job.Sheet.Id, job.Sheet.Name, false, message, 0, 0, 0, 0, 0, [], []);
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

        public List<PendingWarning> Warnings { get; } = new();

        public int Imported { get; set; }

        public int ImportedWithWarnings { get; set; }

        public int Duplicates { get; set; }

        public void Reject(ParsedRow row, string message)
        {
            Errors.Add(new ImportContactErrorDto(row.RowNumber, row.RawPhone ?? row.ContactName, message));
        }
    }

    private sealed record PendingLead(SheetJob Job, ParsedRow Row, Student Student, PlatformCampaign? Platform, List<string> Warnings);

    // the student is kept (not its id): a new student gets its id only on save
    private sealed record PendingWarning(Student Student, string Message);

    // platform text of a row ("fb", "Instagram"...) -> the PlatformCampaign of the campaign (or null)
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
        private readonly string _names;

        public PlatformLookup(Campaign campaign)
        {
            // exact names first, aliases after: an alias never hides a real platform name
            foreach (var pc in campaign.PlatformCampaigns)
                _byName.TryAdd(ImportNormalizer.NormalizeName(pc.Platform.Name), pc);

            foreach (var pc in campaign.PlatformCampaigns)
            {
                var key = ImportNormalizer.NormalizeName(pc.Platform.Name);

                foreach (var aliases in AliasGroups.Where(g => g.Contains(key)))
                    foreach (var alias in aliases)
                        _byName.TryAdd(alias, pc);
            }

            _names = string.Join("، ", campaign.PlatformCampaigns.Select(pc => pc.Platform.Name));
        }

        public PlatformCampaign? Find(string text)
        {
            return _byName.TryGetValue(ImportNormalizer.NormalizeName(text), out var found) ? found : null;
        }

        public string NotFoundMessage(string text)
        {
            return _names.Length == 0
                ? $"المنصة «{text}» غير معروفة والحملة غير مرتبطة بأي منصة، تم تسجيل العميل بدون منصة"
                : $"المنصة «{text}» غير مرتبطة بهذه الحملة (المنصات المرتبطة: {_names})، تم تسجيل العميل بدون منصة";
        }
    }
}