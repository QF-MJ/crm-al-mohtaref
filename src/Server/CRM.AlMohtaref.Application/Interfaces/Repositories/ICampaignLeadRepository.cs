using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface ICampaignLeadRepository :
    IExistsRepository<CampaignLead, Guid>,
    IUpdateStatusRepository<CampaignLead, Guid, LeadStatus>
{
    Task UpdateLeadsStatusAsync(Guid campaignTaskId, IEnumerable<Guid> studentIds, LeadStatus status, CancellationToken cancellationToken = default);
    
    Task UpdateContactStatusAsync(Guid campaignTaskId, IEnumerable<Guid> studentIds, ContactStatus status, CancellationToken cancellationToken = default);

    Task UpdateContactStatusAsync(Guid id, ContactStatus status, CancellationToken cancellationToken = default);

    Task UpdateLeadsStatusAsync(Guid studentId, Guid courseId, LeadStatus status, CancellationToken cancellationToken = default);
}
