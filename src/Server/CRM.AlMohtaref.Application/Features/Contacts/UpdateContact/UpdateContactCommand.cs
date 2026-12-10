using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;

[AuthorizePermisions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermisions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermisions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermisions(Role = Role.Manager, Department = "التوجيه الأكاديمي")]
[AuthorizePermisions(Role = Role.Manager, Department = "خدمة العملاء")]
[AuthorizePermisions(Role = Role.Employee, Department = "المبيعات")]
[AuthorizePermisions(Role = Role.Employee, Department = "التسويق")]
[AuthorizePermisions(Role = Role.Employee, Department = "التوجيه الأكاديمي")]
[AuthorizePermisions(Role = Role.Employee, Department = "خدمة العملاء")]

public sealed record UpdateContactCommand(
    Guid Id,
    string FullName,
    string PhoneNumber,
    List<Guid>? TagIds) : IRequest;