using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Students.UpdateStudent;


[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Employee, Department = "المبيعات")]
public sealed record UpdateStudentCommand(
    Guid Id,
    string FullName, 
    List<Guid>? TagIds
) : IRequest;
