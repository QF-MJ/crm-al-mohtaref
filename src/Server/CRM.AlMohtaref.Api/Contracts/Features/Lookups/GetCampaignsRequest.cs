using CRM.AlMohtaref.Api.Contracts.Common;
using CRM.AlMohtaref.Application.Features.Lookups.Queries.GetCampaigns;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Api.Contracts.Features.Lookups;


public sealed record GetCampaignsRequest(string? Title, CampaignStatus? Status) : PagedRequest
{
    public GetCampaignsQuery ToQuery() => new(Title, Status, PageNumber);
}
