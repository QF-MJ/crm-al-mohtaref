using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Features.Campaigns.Dtos;
using CRM.AlMohtaref.Application.Features.Campaigns.GetCampaign;
using CRM.AlMohtaref.Application.Features.Campaigns.GetCampaignsPage;
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Domain.Extensions;
using CRM.AlMohtaref.Infrastructure.Data;
using CRM.AlMohtaref.Infrastructure.Services.ExternalServices;
using Microsoft.EntityFrameworkCore;
using System.Linq;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class CampaignRepository(AppDbContext db)
    : ICampaignRepository
{
    public async Task<bool> ExistsAsync(Guid id, string title, CancellationToken ct = default)
    {
        return await db.Campaigns
            .AnyAsync(c => c.Id != id && c.Title == title, ct);
    }

    public async Task<Campaign?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        return await db.Campaigns
            .Include(c => c.PlatformCampaigns)
            .Include(c => c.Sheets)
            .FirstOrDefaultAsync(u => u.Id == id, ct);
    }

    public async Task<CampaignDto?> GetDetailAsync (Guid id, CancellationToken ct = default)
    {
        return await db.Campaigns
            .AsNoTracking()
            .Where(c => c.Id == id)
            .Select(c => new CampaignDto(
                c.Id,
                c.Title,
                c.Description,
                c.SpreadsheetId,
                c.Budget,
                new CampaignTrackDto(c.TrackId, c.Track.Name),
                c.CreatedByUser.FullName,
                c.CampaignStatus.ToArabicName())
            {
                Platforms = c.PlatformCampaigns
                    .Select(p => new LookupItemDto(p.PlatformId, p.Platform.Name, null))
                    .ToList(),
                Sheets = c.Sheets.Any()
                    ? c.Sheets.Select(s => new CampaignSheetDto(s.Id, s.Name)).ToList()
                    : null
            })
            .FirstOrDefaultAsync(ct);
    }




    public async Task<CampaignsPageDto> SearchAsync(GetCampaignsPageQuery query, CancellationToken ct = default)
    {
        var rows = await db.Campaigns
            .AsNoTracking()
            .Where(c =>
                (query.Budget == null || c.Budget == query.Budget)
                && (string.IsNullOrEmpty(query.Title) || c.Title.Contains(query.Title))
                && (query.CampaignStatus == null || c.CampaignStatus == query.CampaignStatus)
                && (string.IsNullOrEmpty(query.TrackName) || c.Track.Name == query.TrackName)
            )
            .OrderBy(c => c.Id)
            .Skip((query.PageNumber - 1) * PaginationSettings.PageSize)
            .Take(PaginationSettings.PageSize + 1)
            .Select(c => new CampaignListItemDto(
                c.Id,
                c.Title,
                c.Budget,
                c.Track.Name,
                c.CampaignStatus.ToArabicName()))
            .ToListAsync(ct);

        var hasNext = rows.Count > PaginationSettings.PageSize;
        if (hasNext)
        {
            rows.RemoveAt(rows.Count - 1);
        }

        return new CampaignsPageDto
        {
            Items = rows,
            Page = new PageDto
            (
                query.PageNumber,
                hasNext
            )
        };
    }


    public void Add(Campaign campaign)
    {
        db.Campaigns.Add(campaign);
    }


    public async Task<bool> HasLeadsAsync(IEnumerable<Guid> platformCampaignIds, CancellationToken cancellationToken)
    {
        return await db.CampaignLeads
            .AnyAsync(l => l.PlatformCampaignId != null && platformCampaignIds.Contains(l.PlatformCampaignId.Value), cancellationToken);
    }

    public async Task<bool> ExistsAsync(Guid id, CancellationToken ct = default)
    {
        return await db.Campaigns
            .AnyAsync(c => c.Id == id, ct);
    }

    public async Task UpdateStatusAsync(Guid id, CampaignStatus status, CancellationToken ct = default)
    {
        await db.Campaigns
            .Where(c => c.Id == id)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(c => c.CampaignStatus, status), ct);
    }

    // Tracked on purpose: Sheet.LastImportedRow is saved together with the imported rows.
    public async Task<List<Campaign>> GetActiveCampaignsAsync(Guid? campaignId, CancellationToken ct = default)
    {
        return await db.Campaigns
            .Include(c => c.Sheets)
            .Include(c => c.PlatformCampaigns)
                .ThenInclude(pc => pc.Platform)
            .Where(c => c.CampaignStatus == CampaignStatus.InProgress
                && (campaignId == null || c.Id == campaignId))
            .ToListAsync(ct);
    }

    public async Task<HashSet<Guid>> GetStudentIdsWithLeadAsync(Guid campaignId, List<Guid> studentIds, CancellationToken ct = default)
    {
        var ids = await db.CampaignLeads
            .AsNoTracking()
            .Where(l => l.CampaignId == campaignId && studentIds.Contains(l.StudentId))
            .Select(l => l.StudentId)
            .Distinct()
            .ToListAsync(ct);

        return ids.ToHashSet();
    }

    public async Task<HashSet<(Guid CampaignId, Guid StudentId)>> GetExistingLeadKeysAsync(IReadOnlyCollection<Guid> campaignIds, IReadOnlyCollection<Guid> studentIds, CancellationToken ct = default)
    {
        var campaigns = campaignIds.ToList();
        var students = studentIds.ToList();

        var keys = await db.CampaignLeads
            .AsNoTracking()
            .Where(l => campaigns.Contains(l.CampaignId) && students.Contains(l.StudentId))
            .Select(l => new { l.CampaignId, l.StudentId })
            .Distinct()
            .ToListAsync(ct);

        return keys.Select(k => (k.CampaignId, k.StudentId)).ToHashSet();
    }}