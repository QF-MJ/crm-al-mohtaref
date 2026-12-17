
using CRM.AlMohtaref.Application.Features.Campaigns.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.GetCampaignsPage
{
    public class GetCampaignsPageQueryHandler(ICampaignRepository campaigns) : IRequestHandler<GetCampaignsPageQuery , CampaignsPageDto>
    {
        public Task<CampaignsPageDto> Handle(GetCampaignsPageQuery query , CancellationToken cancellationToken)
        {
            return campaigns.SearchAsync(query);
        }

    }
}
