using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Entities.Tasks;
using MediatR;

using TaskStatus = CRM.AlMohtaref.Domain.Entities.Tasks.TaskStatus;
namespace CRM.AlMohtaref.Application.Features.Tasks.CreateTask;

[AuthorizePermisions(Role = Domain.Entities.Users.Role.Manager, Department = "الإدارة")]
[AuthorizePermisions(Role = Domain.Entities.Users.Role.Manager, Department = "المبيعات")]
[AuthorizePermisions(Role = Domain.Entities.Users.Role.Manager, Department = "التسويق")]
[AuthorizePermisions(Role = Domain.Entities.Users.Role.Manager, Department = "التوجيه الأكاديمي")]
[AuthorizePermisions(Role = Domain.Entities.Users.Role.Manager, Department = "خدمة العملاء")]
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
