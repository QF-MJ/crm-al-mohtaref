namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

public record ImportContactErrorDto(
    int RowNumber,
    string? Identifier,
    string ErrorMessage
);
