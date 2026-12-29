using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Infrastructure.Repositories
{
    public class LookupRepository(AppDbContext db) 
        : ILookupRepository
    {
       
        public async Task<IEnumerable<LookupItemDto>> GetCampaignsAsync(CancellationToken ct = default)
        {
            return await db.Campaigns
                 .AsNoTracking()
                 .Select(d => new LookupItemDto(d.Id, null, d.Title))
                 .ToListAsync(ct);
        }

        public async Task<LookupItemDto?> GetDepartmentByIdAsync(Guid id, CancellationToken ct = default)
        {
            return await db.Departments
                    .AsNoTracking()
                    .Where(d => d.Id == id) 
                    .Select(d => new LookupItemDto(d.Id, d.Name, null)) 
                    .FirstOrDefaultAsync(ct);
        }

        public async Task<IEnumerable<LookupItemDto>> GetDepartmentsAsync(CancellationToken ct = default)
        {
            return await db.Departments
                .AsNoTracking()
                .Select(d => new LookupItemDto(d.Id, d.Name, null))
                .ToListAsync(ct);
        }

        public async Task<IEnumerable<LookupItemDto>> GetIssuesAsync(CancellationToken ct = default)
        {
            return await db.Issues
                 .AsNoTracking()
                 .Where(i => i.IssueStatus != IssueStatus.Closed)
                 .Select(d => new LookupItemDto(d.Id, null, d.Title))
                 .ToListAsync(ct);
        }

        public async Task<IEnumerable<LookupItemDto>> GetTagsAsync(CancellationToken ct = default)
        {
            return await db.Tags
                .AsNoTracking()
                .Select(t => new LookupItemDto(t.Id, t.Name, null))
                .ToListAsync(ct);
        }

        public async Task<IEnumerable<LookupItemDto>> GetTracksAsync(CancellationToken ct = default)
        {
            return await db.Tracks
                .AsNoTracking()
               .Select(d => new LookupItemDto(d.Id, d.Name, null))
               .ToListAsync(ct);
        }

        public async Task<IEnumerable<LookupItemDto>> GetUsersByManagerIdAsync(Guid managerId, CancellationToken ct = default)
        {
            var managerPermissions = db.Users
                .Where(m => m.Id == managerId)
                .SelectMany(m => m.UserPermissions)
                .Where(p => p.Role == Role.Manager);

            return await db.Users
                .AsNoTracking()
                .Where(u =>
                    managerPermissions.Any(p => p.Department.Name == "الإدارة") ||
                    (u.Id != managerId &&
                     u.UserPermissions.Any(up => managerPermissions.Select(mp => mp.DepartmentId).Contains(up.DepartmentId))))
                .Select(u => new LookupItemDto(u.Id, u.FullName, null))
                .ToListAsync(ct);
        }

        public async Task<IEnumerable<LookupItemDto>> GetPlatformsAsync(CancellationToken ct = default)
        {
            return await db.Platforms
                .AsNoTracking()
                .Select(p => new LookupItemDto(p.Id, p.Name, null))
                .ToListAsync(ct);
        }

        public async Task<IEnumerable<LookupFieldDto>> GetFieldsAsync(CancellationToken ct = default)
        {
            return await db.Fields
                .AsNoTracking()
                .Select(p => new LookupFieldDto(p.Id, p.DisplayName, p.Configuration.Target))
                .ToListAsync(ct);
        }

        public async Task<IEnumerable<LookupCourseDto>> GetCoursesAsync(
           Guid campaignId,
           CancellationToken ct = default)
        {
            return await db.Courses
                .AsNoTracking()
                .Where(c =>
                    c.TrackId == db.Campaigns
                        .Where(ca => ca.Id == campaignId)
                        .Select(ca => ca.TrackId)
                        .FirstOrDefault()
                    && c.StartTime >  DateOnly.FromDateTime(DateTime.Now))
                .Select(c => new LookupCourseDto(c.Id, c.Name, c.StartTime))
                .ToListAsync(ct);
        }
    }
}
