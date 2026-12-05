using CRM.AlMohtaref.Domain.Entities.Campaigns;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface ICampaignLeadRepository
{
    Task UpdateLeadStatusAsync(Guid campaignTaskId, IEnumerable<Guid> studentIds, LeadStatus status, CancellationToken ct = default);
}
