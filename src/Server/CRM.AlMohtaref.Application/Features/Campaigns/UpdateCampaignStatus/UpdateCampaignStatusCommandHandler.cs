using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns;

public class UpdateCampaignStatusCommandHandler(ICampaignRepository campaignRepository)
    : IRequestHandler<UpdateCampaignStatusCommand>
{

    public async Task Handle(UpdateCampaignStatusCommand request, CancellationToken cancellationToken)
    {

        if (await campaignRepository.ExistsAsync(request.Id))
        {
            throw new NotFoundException("الحملة المطلوبة غير موجودة");
        }

        await campaignRepository.UpdateStatusAsync(request.Id, request.Status, cancellationToken);
    }
}
