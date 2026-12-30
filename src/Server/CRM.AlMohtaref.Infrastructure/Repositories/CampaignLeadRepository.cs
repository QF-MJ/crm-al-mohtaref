using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Enums;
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

    public async Task UpdateLeadsStatusAsync(
      Guid studentId,
      Guid courseId,
      LeadStatus status,
      CancellationToken ct = default)
    {
        await db.CampaignLeads
            .Where(c =>
                c.StudentId == studentId &&
                db.Courses
                    .Where(course => course.Id == courseId)
                    .Select(course => course.CampaignId)
                    .Contains(c.CampaignId))
            .ExecuteUpdateAsync(
                s => s.SetProperty(p => p.Status, status),
                ct);
    }

    public async Task UpdateContactStatusAsync(Guid id, ContactStatus status, CancellationToken ct = default)
    {
        await db.CampaignLeads
            .Where(c => c.Id == id)
            .ExecuteUpdateAsync(s => s.SetProperty(c => c.ContactStatus, status), ct);
    }

    public async Task UpdateContactStatusAsync(Guid campaignTaskId, IEnumerable<Guid> studentIds, ContactStatus status, CancellationToken ct = default)
    {
        await db.CampaignLeads
            .Where(c => c.Campaign.TaskId == campaignTaskId && studentIds.Contains(c.StudentId))
            .ExecuteUpdateAsync(c => c.SetProperty(p => p.ContactStatus, status), ct);
    }
}
