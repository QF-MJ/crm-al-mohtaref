using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;
namespace CRM.AlMohtaref.Application.Features.Tasks.CreateTask;

[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Employee, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Manager, Department = "التوجيه الأكاديمي")]
[AuthorizePermissions(Role = Role.Manager, Department = "خدمة العملاء")]
[AuthorizePermissions(Role = Role.Employee, Department = "خدمة العملاء")]
public record CreateTaskCommand(
    string Title,
    string? Description,
    TaskType Type,
    TaskStatus TaskStatus,
    DateTime StartTime,
    DateTime EndTime,
    Guid AssignedToUserId,
    Guid? ParentTaskId,
    Guid? CampaignId,
    Guid? IssueId,
    List<CreateSubTaskItemCommand>? SubTasks,
    bool IsInternal = false
) : IRequest<Guid>;
