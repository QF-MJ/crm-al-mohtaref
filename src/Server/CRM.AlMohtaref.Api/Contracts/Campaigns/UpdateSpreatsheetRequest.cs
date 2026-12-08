using CRM.AlMohtaref.Application.Features.Campaigns.UpdateSpreatsheet;

namespace CRM.AlMohtaref.Api.Contracts.Campaigns;

public sealed record UpdateSpreatsheetRequest(string Url)
{
    public UpdateSpreatsheetCommand ToCommand(Guid campaignId) => new(
        campaignId,
        Url
    );
}
