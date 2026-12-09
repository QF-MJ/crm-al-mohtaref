
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Tasks.UpdateTaskStatus
{
    public class UpdateTaskStatusCommandHandler(ITaskRepository taskRepository) : IRequestHandler<UpdateTaskStatusCommand>
    {
    
        public async Task Handle(UpdateTaskStatusCommand request, CancellationToken cancellationToken)
        {
            if(!await taskRepository.UpdateStatusAsync(request.TaskId , request.Status , cancellationToken))
            {
                throw new BadRequestException("حدث خطأ أثناء تحديث حالة المهمة");
            }
        }
    }
}
