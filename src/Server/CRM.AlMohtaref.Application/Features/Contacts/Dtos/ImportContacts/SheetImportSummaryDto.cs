namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

public record SheetImportSummaryDto(
    Guid SheetId,
    string? SheetName,
    bool IsSuccess,
    string? SheetErrorMessage,
    int ImportedCount,
    int FailedCount,
    List<ImportContactErrorDto> RowErrors 
);
