using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class CampaignLeadRepository(AppDbContext db)
    : ICampaignLeadRepository
{
    public async Task<bool> ExistsAsync(Guid id, CancellationToken ct = default)
    {
        return await db.CampaignLeads
            .AnyAsync(c => c.Id == id, ct);
    }

    public async Task UpdateStatusAsync(Guid id, LeadStatus status, CancellationToken ct = default)
    {
        await db.CampaignLeads
            .Where(c => c.Id == id)
            .ExecuteUpdateAsync(s => s.SetProperty(c => c.Status, status), ct);
    }

    public async Task UpdateLeadsStatusAsync(Guid campaignTaskId, IEnumerable<Guid> studentIds, LeadStatus status, CancellationToken ct = default)
    {
        await db.CampaignLeads
            .Where(c => c.Campaign.TaskId == campaignTaskId && studentIds.Contains(c.StudentId))
            .ExecuteUpdateAsync(c => c.SetProperty(p => p.Status, status), ct);
    }

}
