using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Tasks;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetActiveTasks;

public sealed class GetActiveTasksQueryHandler(ILookupRepository lookupRepository, ICurrentUserService currentUser)
    : IRequestHandler<GetActiveTasksQuery, IEnumerable<LookupItemDto>>
{
    public async Task<IEnumerable<LookupItemDto>> Handle(GetActiveTasksQuery request, CancellationToken cancellationToken)
    {
        ValidateDepartmentPermissions(request.Type);

        return await lookupRepository.GetActiveTasksByTypeAsync(request.Type, cancellationToken);
    }

    private void ValidateDepartmentPermissions(TaskType taskType)
    {
        if (taskType == TaskType.Normal)
            return;

        if (currentUser.IsAdministrationManager())
            return;

        bool isAllowed = taskType switch
        {
            TaskType.Campaign => currentUser.IsDepartmentManager("التسويق"),
            TaskType.Issue => currentUser.IsDepartmentManager("خدمة العملاء"),
            TaskType.Contact or TaskType.FollowUp or TaskType.Confirmation or TaskType.Placement =>
                currentUser.IsDepartmentManager("المبيعات"),
            _ => false
        };

        if (!isAllowed)
        {
            throw new ForbiddenException("لا تملك الصلاحيات الكافية لعرض هذا النوع من المهام");
        }
    }
}
