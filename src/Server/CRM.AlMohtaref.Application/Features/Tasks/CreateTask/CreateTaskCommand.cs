using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Entities.Tasks;
using MediatR;

using TaskStatus = CRM.AlMohtaref.Domain.Entities.Tasks.TaskStatus;
namespace CRM.AlMohtaref.Application.Features.Tasks.CreateTask;

[AuthorizePermissions(Role = Domain.Entities.Users.Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Domain.Entities.Users.Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Domain.Entities.Users.Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Domain.Entities.Users.Role.Manager, Department = "التوجيه الأكاديمي")]
[AuthorizePermissions(Role = Domain.Entities.Users.Role.Manager, Department = "خدمة العملاء")]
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
    List<CreateSubTaskItemCommand>? SubTasks
) : IRequest<Guid>;
