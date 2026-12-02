using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Tasks.Dtos;
using CRM.AlMohtaref.Application.Interfaces;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Tasks.GetTasks;

public class GetTasksQueryHandler(ITaskRepository taskRepository, IUserRepository userRepository, ICurrentUserService currentUser)
    : IOwnershipChecker<GetTasksQuery>, IRequestHandler<GetTasksQuery, TasksPageDto>
{
    public async Task<TasksPageDto> Handle(GetTasksQuery query, CancellationToken ct)
    {
        if (query.AssignedToUserId.HasValue && !await userRepository.ExistsAsync(query.AssignedToUserId.Value, ct))
        {
            throw new NotFoundException($"المستخدم بالمعرف \"{query.AssignedToUserId}\" غير موجود");
        }

        if (!await IsOwnerAsync(query, ct))
        {
            throw new ForbiddenException("لا تملك صلاحيات عرض هذه المهام");
        }

        return await taskRepository.SearchAsync(query, ct);
    }

    public async Task<bool> IsOwnerAsync(GetTasksQuery query, CancellationToken ct = default)
    {
        if (query.CreatedByUserId.HasValue && query.CreatedByUserId.Value == currentUser.UserId)
            return true;

        if (!query.AssignedToUserId.HasValue)
            return false;

        if (query.AssignedToUserId.Value == currentUser.UserId)
            return true;

        if (currentUser.Permissions == null)
            return false;

        return currentUser.IsAdministrationManager()
            || await userRepository.IsManagerOfUserAsync(query.AssignedToUserId.Value, currentUser.Permissions, ct);
    }
}
