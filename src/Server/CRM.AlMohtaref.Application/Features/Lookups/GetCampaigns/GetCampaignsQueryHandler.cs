using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Lookups.Queries.GetCampaigns;

public sealed class GetCampaignsQueryHandler(ILookupRepository lookupRepository)
    : IRequestHandler<GetCampaignsQuery, LookupPageDto>
{
    public async Task<LookupPageDto> Handle(GetCampaignsQuery request, CancellationToken cancellationToken)
    {
        return await lookupRepository.GetCampaignsAsync(request, cancellationToken);
    }
}
