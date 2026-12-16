using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;

[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Manager, Department = "التوجيه الأكاديمي")]
[AuthorizePermissions(Role = Role.Manager, Department = "خدمة العملاء")]
[AuthorizePermissions(Role = Role.Employee, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Employee, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Employee, Department = "التوجيه الأكاديمي")]
[AuthorizePermissions(Role = Role.Employee, Department = "خدمة العملاء")]

public sealed record UpdateContactCommand(
    Guid Id,
    string FullName,
    string PhoneNumber,
    List<Guid>? TagIds) : IRequest;