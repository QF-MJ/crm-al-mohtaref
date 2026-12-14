using MediatR;

namespace CRM.AlMohtaref.Application.Features.Tasks
{
    public sealed record UpdateTaskStatusCommand(
        Guid TaskId,
        Domain.Entities.Tasks.TaskStatus Status) : IRequest;
}
