
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Tasks.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Tasks.UpdateTaskStatus
{
    public class UpdateTaskStatusCommandHandler(ITaskRepository taskRepository , ICurrentUserService currentUserService 
        , IUserRepository userRepository) 
        : IOwnershipChecker<Guid>, IRequestHandler<UpdateTaskStatusCommand>
    {

        public async Task Handle(UpdateTaskStatusCommand request, CancellationToken cancellationToken)
        {
            var task = await taskRepository.GetByIdNoTrackingAsync(request.TaskId, cancellationToken);

            if (task == null)
            {
                throw new NotFoundException("المهمة غير موجودة");
            }

            if (!await IsOwnerAsync(task.AssignedToUserId, cancellationToken))
            {
                throw new ForbiddenException("ليس لديك صلاحية لتحديث حالة المهمة");
            }

            if (!await taskRepository.UpdateStatusAsync(request.TaskId , request.Status , cancellationToken))
            {
                throw new NotFoundException("حدث خطأ أثناء تحديث حالة المهمة");
            }
        }

        public async Task<bool> IsOwnerAsync(Guid assignedToUserId, CancellationToken ct = default)
        {
            if (assignedToUserId == currentUserService.UserId)
                return true;

            if (currentUserService.Permissions == null)
                return false;

            return currentUserService.IsAdministrationManager()
                || await userRepository.IsManagerOfUserAsync(assignedToUserId, currentUserService.Permissions, ct);
        }
    }
}
