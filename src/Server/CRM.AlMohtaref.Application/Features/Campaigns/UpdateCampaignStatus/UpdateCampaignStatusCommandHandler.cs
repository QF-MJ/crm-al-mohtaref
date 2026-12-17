using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.UpdateCampaignStatus;

public class UpdateCampaignStatusCommandHandler(ICampaignRepository campaignRepository)
    : IRequestHandler<UpdateCampaignStatusCommand>
{
    public async Task Handle(UpdateCampaignStatusCommand request, CancellationToken cancellationToken)
    {
        if (!await campaignRepository.ExistsAsync(request.Id, cancellationToken))
        {
            throw new NotFoundException($"الحملة بالمعرف {request.Id} غير موجودة");
        }

        await campaignRepository.UpdateStatusAsync(request.Id, request.Status, cancellationToken);
    }
}
