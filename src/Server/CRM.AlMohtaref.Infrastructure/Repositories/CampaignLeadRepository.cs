using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class CampaignLeadRepository(AppDbContext db)
    : ICampaignLeadRepository
{
    public async Task UpdateLeadStatusAsync(Guid campaignTaskId, IEnumerable<Guid> studentIds, LeadStatus status, CancellationToken ct = default)
    {
        await db.CampaignLeads
            .Where(c => c.Campaign.TaskId == campaignTaskId && studentIds.Contains(c.StudentId))
            .ExecuteUpdateAsync(c => c.SetProperty(p => p.Status, status), ct);
    }
}
