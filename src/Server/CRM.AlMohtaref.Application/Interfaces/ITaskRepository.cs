using CRM.AlMohtaref.Application.Features.Tasks.Dtos;
using CRM.AlMohtaref.Application.Features.Tasks.GetTasks;
using CRM.AlMohtaref.Application.Interfaces.Common;
using TaskEntity = CRM.AlMohtaref.Domain.Entities.Tasks.Task;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface ITaskRepository :
    ISearchRepository<GetTasksQuery, TasksPageDto>,
    IGetByIdRepository<TaskEntity, Guid>,
    IDeleteRepository<TaskEntity, Guid>,
    IGetDetailRepository<TaskDetailsDto, Guid>,
    IExistsRepository<TaskEntity, Guid>
{
    Task<bool> HasDependenciesAsync(Guid taskId, CancellationToken ct = default);

    Task<bool> IsLeadAssignedToUserAsync(Guid userId, Guid campaignLeadId, CancellationToken ct = default);

    Task<bool> IsCampaignTaskAsync(Guid taskId, CancellationToken ct = default);

    Task<TaskSummaryDto?> GetByCampaignIdAsync(Guid campaignId, CancellationToken ct = default);

    void Add(TaskEntity task);

    Task<bool> UpdateStatusAsync(Guid taskId, Domain.Entities.Tasks.TaskStatus newStatus, CancellationToken ct = default);

    Task<TaskEntity?> GetByIdNoTrackingAsync(Guid id, CancellationToken ct = default);

}
