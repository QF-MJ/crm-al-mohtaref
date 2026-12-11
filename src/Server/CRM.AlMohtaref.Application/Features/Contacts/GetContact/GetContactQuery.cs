using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Contacts;

[AuthorizePermisions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermisions(Role = Role.Employee, Department = "المبيعات")]
[AuthorizePermisions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermisions(Role = Role.Employee, Department = "خدمة العملاء")]
[AuthorizePermisions(Role = Role.Manager, Department = "خدمة العملاء")]
[AuthorizePermisions(Role = Role.Employee, Department = "التوجيه الأكاديمي")]
[AuthorizePermisions(Role = Role.Manager, Department = "التوجيه الأكاديمي")]
public sealed record GetContactQuery(
    Guid StudentId,
    List<UnifiedProfileSection> Sections
) : IRequest<ContactDetailDto>;
