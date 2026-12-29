using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.UpdateContactStatus;

public class UpdateContactStatusCommandHandler(ICampaignLeadRepository campaignLeadRepository)
    : IRequestHandler<UpdateContactStatusCommand>
{
    public async Task Handle(UpdateContactStatusCommand request, CancellationToken cancellationToken)
    {
        if (!await campaignLeadRepository.ExistsAsync(request.Id, cancellationToken))
        {
            throw new NotFoundException($"العميل بالمعرف {request.Id} غير موجود");
        }

        await campaignLeadRepository.UpdateContactStatusAsync(request.Id, request.Status, cancellationToken);
    }
}
