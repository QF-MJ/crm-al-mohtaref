namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

public record ImportWarningDto(
    Guid StudentId,
    string Message
);