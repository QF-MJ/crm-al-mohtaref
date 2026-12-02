using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Campaigns;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface ICampaignLeadRepository : 
    IExistsRepository<CampaignLead, Guid>,
    IUpdateStatusRepository<CampaignLead, Guid, LeadStatus>
{
}
