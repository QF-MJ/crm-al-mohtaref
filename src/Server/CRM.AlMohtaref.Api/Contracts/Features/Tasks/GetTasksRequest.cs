using CRM.AlMohtaref.Api.Contracts.Common;
using CRM.AlMohtaref.Application.Features.Tasks.GetTasks;
using CRM.AlMohtaref.Domain.Entities.Tasks;

namespace CRM.AlMohtaref.Api.Contracts.Features.Tasks;

public sealed record GetTasksRequest(string? Title = null, TaskType? Type = null, DateTime? StartTime = null, DateTime? EndTime = null, 
    Guid? AssignedToUserId = null, Guid? CreatedByUserId = null, bool GroupBySubTask = false, Guid? DepartmentId = null)
    : PagedRequest
{
    public GetTasksQuery ToQuery() => new(
        AssignedToUserId,
        CreatedByUserId,
        PageNumber,
        Title,
        Type,
        StartTime,
        EndTime,
        GroupBySubTask,
        DepartmentId
    );
}
