using CRM.AlMohtaref.Application.Features.Campaigns.UpdateCampaign;

namespace CRM.AlMohtaref.Api.Contracts.Features.Campaigns;

public sealed record UpdateCampaignRequest(string Title, string Description, Guid TrackId, decimal Budget, List<Guid> PlatformIds)
{
    public UpdateCampaignCommand ToCommand(Guid id) => new(
        id,
        Title,
        Description,
        TrackId,
        Budget,
        PlatformIds
    );
}