using CRM.AlMohtaref.Application.Features.Campaigns.UpdateLeadStatus;
using CRM.AlMohtaref.Domain.Entities.Campaigns;

namespace CRM.AlMohtaref.Api.Contracts.Features.Campaigns;

public sealed record UpdateLeadStatusRequest(LeadStatus Status)
{
    public UpdateLeadStatusCommand ToCommand(Guid id) => new(id, Status);
}
