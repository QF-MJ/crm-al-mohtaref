using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Features.Campaigns.Dtos;
using CRM.AlMohtaref.Application.Features.Campaigns.GetCampaign;
using CRM.AlMohtaref.Application.Features.Campaigns.GetCampaignsPage;
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Domain.Extensions;
using CRM.AlMohtaref.Infrastructure.Data;
using CRM.AlMohtaref.Infrastructure.ExternalServices;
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

    public async Task<CampaignDto?> GetDtoByIdAsync(Guid id, CancellationToken ct = default)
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
                    .Select(p => new LookupItemDto(p.PlatformId, p.Platform.Name))
                    .ToList(),
                Sheets = c.Sheets.Any()
                    ? c.Sheets.Select(s => new CampaignSheetDto(s.Id, s.Name)).ToList()
                    : null
            })
            .FirstOrDefaultAsync(ct);
    }




    public async Task<CampaignsPageDto> GetAllAsync(GetCampaignsPageQuery query, CancellationToken ct = default)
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


    public async Task AddAsync(Campaign campaign)
    {
        await db.Campaigns.AddAsync(campaign);
        await db.SaveChangesAsync();
    }

    
    public async Task<bool> HasLeadsAsync(IEnumerable<Guid> platformCampaignIds, CancellationToken cancellationToken)
    {
        return await db.CampaignLeads
            .AnyAsync(l => platformCampaignIds.Contains(l.PlatformCampaignId), cancellationToken);
    }

    public async Task<bool> ExistsAsync(Guid id, CancellationToken ct = default)
    {
        return await db.Campaigns
            .AnyAsync(c => c.Id == id, ct);
    }

    public async Task<int> UpdateStatusAsync(Guid id, CampaignStatus status, CancellationToken ct = default)
    {
        return await db.Campaigns
            .Where(c => c.Id == id)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(c => c.CampaignStatus, status), ct);
    }
}
