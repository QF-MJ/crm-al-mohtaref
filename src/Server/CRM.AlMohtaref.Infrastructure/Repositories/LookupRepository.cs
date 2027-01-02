using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Features.Lookups.GetTags;
using CRM.AlMohtaref.Application.Features.Lookups.Queries.GetCampaigns;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Infrastructure.Data;
using CRM.AlMohtaref.Infrastructure.Services.ExternalServices;
using Microsoft.EntityFrameworkCore;

using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Infrastructure.Repositories
{
    public class LookupRepository(AppDbContext db) 
        : ILookupRepository
    {
        public async Task<LookupItemDto?> GetDepartmentByIdAsync(Guid id, CancellationToken ct = default)
        {
            return await db.Departments
                    .AsNoTracking()
                    .Where(d => d.Id == id) 
                    .Select(d => new LookupItemDto(d.Id, d.Name, null)) 
                    .FirstOrDefaultAsync(ct);
        }

        public async Task<IEnumerable<LookupItemDto>> GetUsersByManagerIdAsync(Guid managerId, Guid? departmentId, CancellationToken ct = default)
        {
            var managerPermissions = db.Users
                .Where(m => m.Id == managerId)
                .SelectMany(m => m.UserPermissions)
                .Where(p => p.Role == Role.Manager);

            return await db.Users
                .AsNoTracking()
                .Where(u =>
                    (!departmentId.HasValue ||  u.UserPermissions.Any(up => up.DepartmentId == departmentId)) 
                    && (
                        managerPermissions.Any(p => p.Department.Name == "الإدارة") ||
                        (u.Id != managerId &&
                        u.UserPermissions.Any(up => managerPermissions.Select(mp => mp.DepartmentId).Contains(up.DepartmentId))))
                    )
                .Select(u => new LookupItemDto(u.Id, u.FullName, null))
                .Distinct()
                .ToListAsync(ct);
        }

        public async Task<IEnumerable<LookupCourseDto>> GetCoursesByCampaignIdAsync(Guid campaignId, CancellationToken ct = default)
        {
            return await db.Courses
                .AsNoTracking()
                .Where(c =>
                    c.TrackId == db.Campaigns
                        .Where(ca => ca.Id == campaignId)
                        .Select(ca => ca.TrackId)
                        .FirstOrDefault()
                    && c.StartTime >  DateTime.Now)
                .Select(c => new LookupCourseDto(c.Id, c.Name, c.StartTime))
                .ToListAsync(ct);
        }

        public async Task<LookupsDto> GetAllLookupsAsync(CancellationToken cancellationToken = default)
        {
            var combined = await db.Fields
                .Select(x => new { Type = "Field", x.Id, x.Name, x.Configuration.Target})
                .Concat(db.Platforms.Select(x => new { Type = "Platform", x.Id, x.Name, Target = (QuestionTarget?)null }))
                .Concat(db.Tracks.Select(x => new { Type = "Track", x.Id, x.Name, Target = (QuestionTarget?)null }))
                .Concat(db.Departments.Select(x => new { Type = "Department", x.Id, x.Name, Target = (QuestionTarget?)null }))
                .AsNoTracking()
                .ToListAsync(cancellationToken);

            return new LookupsDto
            {
                Fields = combined
                    .Where(x => x.Type == "Field")
                    .Select(x => new LookupFieldDto(x.Id, x.Name, x.Target!.Value))
                    .ToList(),

                Platforms = combined
                    .Where(x => x.Type == "Platform")
                    .Select(x => new LookupItemDto(x.Id, x.Name))
                    .ToList(),

                Tracks = combined
                    .Where(x => x.Type == "Track")
                    .Select(x => new LookupItemDto(x.Id, x.Name))
                    .ToList(),

                Departments = combined
                    .Where(x => x.Type == "Department")
                    .Select(x => new LookupItemDto(x.Id, x.Name))
                    .ToList()
            };
        }

        public async Task<LookupPageDto> GetCampaignsAsync(GetCampaignsQuery query, CancellationToken ct = default)
        {
            var pageSize = PaginationSettings.PageSize;

            var campaignsQuery = db.Campaigns.AsNoTracking();

            if (query.Status.HasValue)
                campaignsQuery = campaignsQuery.Where(c => c.CampaignStatus == query.Status.Value);

            if (!string.IsNullOrWhiteSpace(query.Title))
                campaignsQuery = campaignsQuery.Where(c => c.Title.Contains(query.Title));

            var items = await campaignsQuery
                .OrderBy(c => c.Title)
                .Skip((query.PageNumber - 1) * pageSize)
                .Take(pageSize + 1)
                .Select(c => new LookupItemDto(c.Id, null, c.Title))
                .ToListAsync(ct);

            var hasNextPage = items.Count > pageSize;
            if (hasNextPage)
                items.RemoveAt(pageSize);

            return new LookupPageDto(items, new PageDto(query.PageNumber, hasNextPage));
        }

        public async Task<LookupPageDto> GetTagsAsync(GetTagsQuery query, CancellationToken ct = default)
        {
            var pageSize = PaginationSettings.PageSize;

            var tagsQuery = db.Tags.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(query.Name))
                tagsQuery = tagsQuery.Where(t => t.Name.Contains(query.Name));

            var items = await tagsQuery
                .OrderBy(t => t.Name)
                .Skip((query.PageNumber - 1) * pageSize)
                .Take(pageSize + 1)
                .Select(t => new LookupItemDto(t.Id, t.Name, null))
                .ToListAsync(ct);

            var hasNextPage = items.Count > pageSize;
            if (hasNextPage)
                items.RemoveAt(pageSize);

            return new LookupPageDto(items, new PageDto(query.PageNumber, hasNextPage));
        }

    }
}
