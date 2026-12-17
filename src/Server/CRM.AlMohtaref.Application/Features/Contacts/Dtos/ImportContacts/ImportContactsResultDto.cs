namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

public record ImportContactsResultDto(
    int TotalSheetsProcessed,
    int TotalRows,
    int ImportedCount,
    int ImportedWithWarningsCount,
    int DuplicateCount,
    int FailedCount,
    List<SheetImportSummaryDto> SheetResults,
    List<CampaignErrorDto> CampaignErrors
);
