using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Features.Issues.Dtos;
using CRM.AlMohtaref.Application.Features.Issues.GetIssues;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Issues;
using CRM.AlMohtaref.Domain.Extensions;
using CRM.AlMohtaref.Infrastructure.Data;
using CRM.AlMohtaref.Infrastructure.Services.ExternalServices;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class IssueRepository(AppDbContext db) : IIssueRepository
{
    public async Task<Issue?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        return await db.Issues.FirstOrDefaultAsync(i => i.Id == id, ct);
    }

    public async Task<IssuesPageDto> SearchAsync(GetIssuesQuery query, CancellationToken ct = default)
    {
        PageDto page = new PageDto(query.PageNumber, false);

        bool hasTaskFilter = query.AssignedToUserId.HasValue
                || !string.IsNullOrWhiteSpace(query.ContactName)
                || query.StartTime.HasValue
                || query.EndTime.HasValue;

        var rawIssues = await db.Issues
            .AsNoTracking()
            .Where(i => (!query.CreatedByUserId.HasValue || query.CreatedByUserId == i.CreatedByUserId)
                && (!query.IssueStatus.HasValue || query.IssueStatus == i.IssueStatus)
                && (!query.IssueType.HasValue || query.IssueType == i.IssueType)
                && (string.IsNullOrWhiteSpace(query.Title) || i.Title.Contains(query.Title.Trim()))
                && (!hasTaskFilter || (i.Task != null
                    && (!query.AssignedToUserId.HasValue || query.AssignedToUserId == i.Task.AssignedToUserId)
                    && (string.IsNullOrWhiteSpace(query.ContactName) || i.Task.SubTasks.Any(st => 
                            st.StudentTasks.Any(s => s.Student.Contact.FullName.Contains(query.ContactName.Trim())) )
                    && (!query.StartTime.HasValue || i.Task.StartTime >= query.StartTime.Value)
                    && (!query.EndTime.HasValue || i.Task.EndTime <= query.EndTime.Value))))
            )
            .OrderByDescending(i => i.Task.EndTime)
            .ThenBy(i => i.Id)
            .Skip((query.PageNumber - 1) * PaginationSettings.PageSize)
            .Take(PaginationSettings.PageSize + 1)
            .Select(i => new
            {
                i.Id,
                i.Title,
                i.IssueStatus,
                EndTime = i.Task != null ? (DateTime?)i.Task.EndTime : null,
                FullName = i.Task != null && i.Task.AssignedToUser != null ? i.Task.AssignedToUser.FullName : null
            })
            .ToListAsync(ct);

        if (rawIssues.Count > PaginationSettings.PageSize)
        {
            page.HasNextPage = true;
            rawIssues.RemoveAt(rawIssues.Count - 1);
        }

        var issues = rawIssues
            .Select(i => new IssueDto(i.Id, i.Title, i.IssueStatus.ToIssueStatusString(),i.IssueStatus, i.EndTime, i.FullName))
            .ToList();

        return new IssuesPageDto(page, issues);
    }

}
