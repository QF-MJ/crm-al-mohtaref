using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;

public class ImportContactsCommandHandler(ICampaignRepository campaignRepository, IContactsImportService importService)
    : IRequestHandler<ImportContactsCommand, ImportContactsResultDto>
{
    public async Task<ImportContactsResultDto> Handle(ImportContactsCommand request, CancellationToken ct)
    {
        var campaigns = await campaignRepository.GetActiveCampaignsAsync(request.CampaignId, ct);

        if (campaigns.Count == 0)
        {
            if (request.CampaignId.HasValue)
                throw new NotFoundException($"الحملة المطلوبة غير موجودة أو غير نشطة");

            return new ImportContactsResultDto(0, 0, 0, 0, 0, 0, [], []);
        }

        var campaignErrors = campaigns
            .Where(c => string.IsNullOrWhiteSpace(c.SpreadsheetId))
            .Select(c => new CampaignErrorDto(c.Id, c.Title, "لم يتم ربط الحملة بملف جدول بيانات (Google Sheet)"))
            .ToList();

        var withSpreadsheet = campaigns.Where(c => !string.IsNullOrWhiteSpace(c.SpreadsheetId)).ToList();

        var sheetResults = withSpreadsheet.Count == 0
            ? new List<SheetImportSummaryDto>()
            : await importService.ImportAsync(withSpreadsheet, ContactMatchMode.Phone, ct);

        return new ImportContactsResultDto(
            sheetResults.Count,
            sheetResults.Sum(s => s.TotalRows),
            sheetResults.Sum(s => s.ImportedCount),
            sheetResults.Sum(s => s.ImportedWithWarningsCount),
            sheetResults.Sum(s => s.DuplicateCount),
            sheetResults.Sum(s => s.FailedCount),
            sheetResults,
            campaignErrors
        );
    }
}
