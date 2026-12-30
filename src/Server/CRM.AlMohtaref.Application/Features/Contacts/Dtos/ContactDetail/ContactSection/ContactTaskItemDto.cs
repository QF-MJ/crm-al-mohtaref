namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.ContactSection;

public record ContactTaskItemDto(
    Guid Id,
    string Title,
    string Type,
    string Status
);
