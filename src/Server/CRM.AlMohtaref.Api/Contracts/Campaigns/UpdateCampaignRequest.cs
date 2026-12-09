using CRM.AlMohtaref.Application.Features.Campaigns;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Api.Contracts.Campaigns;

public record UpdateCampaignRequest(string Title, string Description, Guid TrackId, decimal Budget, List<Guid> PlatformIds)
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