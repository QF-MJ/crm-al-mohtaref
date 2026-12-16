using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;
using TaskStatus = CRM.AlMohtaref.Domain.Entities.Tasks.TaskStatus;

namespace CRM.AlMohtaref.Application.Features.Tasks.UpdateTask;


[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Manager, Department = "التوجيه الأكاديمي")]
[AuthorizePermissions(Role = Role.Manager, Department = "خدمة العملاء")]
public record UpdateTaskCommand(
    Guid TaskId,
    string Title,
    string? Description,
    TaskStatus Status,
    DateTime StartTime,
    DateTime EndTime,
    Guid AssignedToUserId
) : IRequest;
