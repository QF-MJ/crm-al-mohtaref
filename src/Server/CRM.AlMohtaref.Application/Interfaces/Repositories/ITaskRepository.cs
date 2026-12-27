using CRM.AlMohtaref.Application.Features.Tasks.Dtos;
using CRM.AlMohtaref.Application.Features.Tasks.GetTasks;
using CRM.AlMohtaref.Application.Interfaces.Common;
using TaskEntity = CRM.AlMohtaref.Domain.Entities.Tasks.Task;
using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface ITaskRepository :
    IAddRepository<TaskEntity>,
    ISearchRepository<GetTasksQuery, TasksPageDto>,
    IGetByIdRepository<TaskEntity, Guid>,
    IDeleteByIdRepository<TaskEntity, Guid>,
    IGetDetailRepository<TaskDetailsDto, Guid>,
    IExistsRepository<TaskEntity, Guid>
{
    Task<bool> HasDependenciesAsync(Guid taskId, CancellationToken ct = default);

    Task<bool> IsLeadAssignedToUserAsync(Guid userId, Guid campaignLeadId, CancellationToken ct = default);

    Task<bool> IsCampaignTaskAsync(Guid taskId, CancellationToken ct = default);

    Task<TaskSummaryDto?> GetByCampaignIdAsync(Guid campaignId, CancellationToken ct = default);

    Task<TaskEntity?> GetByIdNoTrackingAsync(Guid id, CancellationToken ct = default);

    Task<bool> UpdateStatusAsync(Guid id, TaskStatus status, CancellationToken cancellationToken = default);

    void AddRange(IList<TaskEntity> tasks);
}
