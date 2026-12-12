using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos;

namespace CRM.AlMohtaref.Application.Features.Contacts.GetContacts;

public record ContactsPageDto
(
    List<ContactItemDto> Items,
    PageDto Page
);
