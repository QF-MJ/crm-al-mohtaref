using CRM.AlMohtaref.Application.Common.Queries;
using CRM.AlMohtaref.Application.Features.Tasks.Dtos;
using CRM.AlMohtaref.Domain.Entities.Tasks;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Tasks.GetTasks;

public sealed record GetTasksQuery(
    Guid? AssignedToUserId = null,
    Guid? CreatedByUserId = null,
    int PageNumber = 1,
    string? Title = null,
    TaskType? Type = null,
    DateTime? StartTime = null,
    DateTime? EndTime = null,
    bool GroupBySubTask = false,
    Guid? DepartmentId = null
) : PagedQuery(PageNumber), IRequest<TasksPageDto>;
