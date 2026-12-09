using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

namespace CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;

public record ImportContactsResultDto(
    int TotalSheetsProcessed,
    int TotalImportedContacts,
    int TotalFailedContacts,
    List<CampaignErrorDto> CampaignErrors,
    List<SheetImportSummaryDto> SheetResults
);