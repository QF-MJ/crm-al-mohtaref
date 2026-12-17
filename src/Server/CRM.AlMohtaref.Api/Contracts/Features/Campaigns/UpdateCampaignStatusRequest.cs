using CRM.AlMohtaref.Application.Features.Campaigns.UpdateCampaignStatus;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Api.Contracts.Features.Campaigns;

public sealed record UpdateCampaignStatusRequest(CampaignStatus Status)
{
    public UpdateCampaignStatusCommand ToCommand(Guid id) => new(
        id,
        Status
    );
}
