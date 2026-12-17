using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Tasks.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Tasks.GetTaskByCampaignId;

public sealed class GetTaskByCampaignIdQueryHandler(ITaskRepository taskRepository)
    : IRequestHandler<GetTaskByCampaignIdQuery, TaskSummaryDto>
{
    public async Task<TaskSummaryDto> Handle(GetTaskByCampaignIdQuery query, CancellationToken ct)
    {
        var task = await taskRepository.GetByCampaignIdAsync(query.CampaignId, ct);

        if (task == null)
        {
            throw new NotFoundException($"لا توجد مهمة مرتبطة بالحملة بالمعرف \"{query.CampaignId}\".");
        }

        return task;
    }
}
