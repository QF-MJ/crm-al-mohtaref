using CRM.AlMohtaref.Application.Features.Tasks.UpdateTask;
using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Api.Contracts.Features.Tasks;

public sealed record UpdateTaskRequest(string Title, string? Description, TaskStatus Status,
    DateTime StartTime, DateTime EndTime, Guid AssignedToUserId)
{
    public UpdateTaskCommand ToCommand(Guid taskId) => new(
        taskId,
        Title,
        Description,
        Status,
        StartTime,
        EndTime,
        AssignedToUserId
    );
}
