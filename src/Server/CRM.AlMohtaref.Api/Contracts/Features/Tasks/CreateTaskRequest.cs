using CRM.AlMohtaref.Application.Features.Tasks.CreateTask;
using CRM.AlMohtaref.Domain.Entities.Tasks;
using TaskStatus = CRM.AlMohtaref.Domain.Entities.Tasks.TaskStatus;

namespace CRM.AlMohtaref.Api.Contracts.Features.Tasks;

public sealed record CreateTaskRequest(string Title, string? Description, TaskType Type, TaskStatus TaskStatus,
    DateTime StartTime, DateTime EndTime, Guid AssignedToUserId, Guid? ParentTaskId,
    Guid? CampaignId, Guid? IssueId, List<CreateSubTaskRequestItem>? SubTasks)
{
    public CreateTaskCommand ToCommand() => new(
        Title,
        Description,
        Type,
        TaskStatus,
        StartTime,
        EndTime,
        AssignedToUserId,
        ParentTaskId,
        CampaignId,
        IssueId,
        SubTasks?.Select(s => s.ToCommand()).ToList()
    );
}
