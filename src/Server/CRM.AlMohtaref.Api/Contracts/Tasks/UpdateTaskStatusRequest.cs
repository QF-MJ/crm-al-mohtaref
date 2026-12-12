using CRM.AlMohtaref.Application.Features.Tasks;

namespace CRM.AlMohtaref.Api.Contracts.Tasks
{
    public class UpdateTaskStatusRequest
    {
        public  Domain.Entities.Tasks.TaskStatus TaskStatus { get; set; }

        public UpdateTaskStatusCommand ToCommand(Guid taskId) => new(
            taskId,
            TaskStatus
        );
    }
}
