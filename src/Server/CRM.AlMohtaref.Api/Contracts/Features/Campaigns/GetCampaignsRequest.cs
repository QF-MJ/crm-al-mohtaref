using CRM.AlMohtaref.Api.Contracts.Common;
using CRM.AlMohtaref.Application.Features.Campaigns.GetCampaignsPage;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Api.Contracts.Features.Campaigns;

public sealed record GetCampaignsRequest(string? Title = null, decimal? Budget = null
    , string? TrackName = null, CampaignStatus? CampaignStatus = null) 
    : PagedRequest
{
    public GetCampaignsPageQuery ToQuery() => new(
        PageNumber,
        Title,
        Budget,
        TrackName,
        CampaignStatus
    );
}
