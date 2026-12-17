using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Tasks.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Tasks.GetTasks;

public class GetTasksQueryHandler(ITaskRepository taskRepository, IUserRepository userRepository,
    ICurrentUserService currentUser, ILookupRepository lookup)
    : IOwnershipChecker<GetTasksQuery>, IRequestHandler<GetTasksQuery, TasksPageDto>
{
    public async Task<TasksPageDto> Handle(GetTasksQuery query, CancellationToken ct)
    {
        ValidateDepartmentPermissions(query.Type);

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

        if (query.AssignedToUserId.HasValue && query.AssignedToUserId.Value == currentUser.UserId)
            return true;

        if (currentUser.Permissions == null)
            return false;

        if (currentUser.IsAdministrationManager())
            return true;

        if (query.DepartmentId.HasValue)
        {
            var department = await lookup.GetDepartmentByIdAsync(query.DepartmentId.Value, ct);
            if (department != null && currentUser.IsDepartmentManager(department.Name))
                return true;
        }

        if (query.AssignedToUserId.HasValue)
            return await userRepository.IsManagerOfUserAsync(query.AssignedToUserId.Value, currentUser.Permissions, ct);

        return false;
    }

    private void ValidateDepartmentPermissions(TaskType? taskType)
    {
        if (!taskType.HasValue || taskType == TaskType.Normal)
            return;

        if (currentUser.IsAdministrationManager())
            return;

        bool isAllowed = taskType switch
        {
            TaskType.Campaign => currentUser.IsDepartmentMember("التسويق"),
            TaskType.Issue => currentUser.IsDepartmentMember("خدمة العملاء"),
            TaskType.Contact or TaskType.FollowUp or TaskType.Confirmation or TaskType.Placement =>
                currentUser.IsDepartmentMember("المبيعات"),
            _ => false
        };

        if (!isAllowed)
        {
            throw new ForbiddenException("لا تملك الصلاحيات الكافية لعرض هذا النوع من المهام");
        }
    }

}
