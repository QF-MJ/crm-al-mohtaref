namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.ContactSection;

public record ContactMainInfoDto(
    Guid Id,
    string FullName,
    string PhoneNumber,
    string CreatedByUserName
);
