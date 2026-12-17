using CRM.AlMohtaref.Application.Features.Tasks.UpdateTaskStatus;
using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Api.Contracts.Features.Tasks;

public sealed record UpdateTaskStatusRequest(TaskStatus TaskStatus)
{
    public UpdateTaskStatusCommand ToCommand(Guid taskId) => new(
        taskId,
        TaskStatus
    );
}
