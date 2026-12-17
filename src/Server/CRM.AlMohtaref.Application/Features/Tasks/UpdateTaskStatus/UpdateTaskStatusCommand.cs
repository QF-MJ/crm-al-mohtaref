using MediatR;

namespace CRM.AlMohtaref.Application.Features.Tasks.UpdateTaskStatus
{
    public sealed record UpdateTaskStatusCommand(
        Guid TaskId,
        Domain.Enums.TaskStatus Status) : IRequest;
}
