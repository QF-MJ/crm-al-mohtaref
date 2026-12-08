using CRM.AlMohtaref.Application.Features.Campaigns.UpdateSpreatsheet;

namespace CRM.AlMohtaref.Api.Contracts.Campaigns;

public sealed record UpdateSpreadsheetRequest(string Url)
{
    public UpdateSpreadsheetCommand ToCommand(Guid campaignId) => new(
        campaignId,
        Url
    );
}
