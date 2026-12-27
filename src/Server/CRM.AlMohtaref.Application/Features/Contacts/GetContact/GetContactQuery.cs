using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Contacts.GetContact;

[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Employee, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Employee, Department = "خدمة العملاء")]
[AuthorizePermissions(Role = Role.Manager, Department = "خدمة العملاء")]
[AuthorizePermissions(Role = Role.Employee, Department = "التوجيه الأكاديمي")]
[AuthorizePermissions(Role = Role.Manager, Department = "التوجيه الأكاديمي")]
public sealed record GetContactQuery(
    Guid? ContactId,
    Guid? StudentId,
    List<UnifiedProfileSection> Sections
) : IRequest<ContactDetailDto>;

