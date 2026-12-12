
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Tasks.UpdateTaskStatus
{
    public class UpdateTaskStatusCommandHandler(ITaskRepository taskRepository , ICurrentUserService currentUserService , IUserRepository userRepository) : IRequestHandler<UpdateTaskStatusCommand>
    {

        public async Task Handle(UpdateTaskStatusCommand request, CancellationToken cancellationToken)
        {
            var task = await taskRepository.GetByIdNoTrackingAsync(request.TaskId, cancellationToken);

            if (task == null)
            {
                throw new NotFoundException("المهمة غير موجودة");
            }

            if (!await userRepository.IsManagerOfUserAsync(task.AssignedToUserId , currentUserService.Permissions! , cancellationToken) 
                 && task.AssignedToUserId != currentUserService.UserId)
            {
                throw new ForbiddenException("ليس لديك صلاحية لتحديث حالة المهمة");
            }

            if (!await taskRepository.UpdateStatusAsync(request.TaskId , request.Status , cancellationToken))
            {
                throw new NotFoundException("حدث خطأ أثناء تحديث حالة المهمة");
            }
        }
    }
}
