using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.ContactSection;

public record ContactNoteDto(
    Guid Id,
    string Text,
    NoteSource Source,
    string CreatedByUserName
);
