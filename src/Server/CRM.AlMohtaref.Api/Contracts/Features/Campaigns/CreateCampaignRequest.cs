using CRM.AlMohtaref.Application.Features.Campaigns.CreateCampaign;

namespace CRM.AlMohtaref.Api.Contracts.Features.Campaigns;

public sealed record CreateCampaignRequest(string Title, string Description, Guid TrackId, decimal Budget, List<Guid> PlatformIds)
{
    public CreateCampaignCommand ToCommand() => new(
        Title,
        Description,
        TrackId,
        Budget,
        PlatformIds
    );
}