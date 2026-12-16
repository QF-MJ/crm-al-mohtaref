using CRM.AlMohtaref.Application.Features.Tasks.CreateTask;
using CRM.AlMohtaref.Domain.Entities.Tasks;
using System.Data;
using TaskStatus = CRM.AlMohtaref.Domain.Entities.Tasks.TaskStatus;

namespace CRM.AlMohtaref.Api.Contracts.Tasks;

public class CreateTaskRequest
{
    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    public TaskType Type { get; set; }

    public TaskStatus TaskStatus { get; set; }

    public DateTime StartTime { get; set; }

    public DateTime EndTime { get; set; }

    public Guid AssignedToUserId { get; set; }

    public Guid? ParentTaskId { get; set; }

    public Guid? CampaignId { get; set; }

    public Guid? IssueId { get; set; }

    public List<CreateSubTaskRequestItem>? SubTasks { get; set; }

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
        SubTasks?.Select(s => new CreateSubTaskItemCommand(s.ContactId, s.StudentIds)).ToList()
    );
}