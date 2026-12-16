using CRM.AlMohtaref.Application.Features.Campaigns.UpdateLeadStatus;
using CRM.AlMohtaref.Domain.Entities.Campaigns;

namespace CRM.AlMohtaref.Api.Contracts.Campaigns;

public record UpdateLeadStatusRequest(LeadStatus Status)
{
    public UpdateLeadStatusCommand ToCommand(Guid id) => new(id, Status);
}
