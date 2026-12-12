namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

public record SheetImportSummaryDto(
    Guid SheetId,
    string? SheetName,
    bool IsSuccess,
    string? SheetErrorMessage,
    int TotalRows,
    int ImportedCount,
    int ImportedWithWarningsCount,
    int DuplicateCount,
    int FailedCount,
    List<ImportWarningDto> Warnings,
    List<ImportContactErrorDto> RowErrors
);
