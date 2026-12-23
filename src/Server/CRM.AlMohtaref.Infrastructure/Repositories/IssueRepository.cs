using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Features.Issues.Dtos;
using CRM.AlMohtaref.Application.Features.Issues.GetIssues;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Issues;
using CRM.AlMohtaref.Domain.Extensions;
using CRM.AlMohtaref.Infrastructure.Data;
using CRM.AlMohtaref.Infrastructure.Services.ExternalServices;
using Microsoft.EntityFrameworkCore;
using static CRM.AlMohtaref.Application.Interfaces.Repositories.IIssueRepository;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class IssueRepository(AppDbContext db) : IIssueRepository
{
    public void Add(Issue issue)
    {
        db.Issues.Add(issue);
    }

    public async Task<IssueWithAssignee?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        return await db.Issues
            .Where(i => i.Id == id)
            .Select(i => new IssueWithAssignee(
                i,
                i.Task != null ? i.Task.AssignedToUserId : null
            ))
            .FirstOrDefaultAsync(ct);
    }

    public async Task<IssueDetailsDto?> GetDetailAsync(Guid id, CancellationToken ct = default)
    {
        var rawIssue = await db.Issues
            .AsNoTracking()
            .Where(i => i.Id == id)
            .Select(i => new
            {
                i.Id,
                i.Title,
                i.Description,
                i.ResolutionNote,
                i.IssueStatus,
                i.IssueType,
                i.EscalationLevel,
                i.TaskId,
                TaskTitle = i.Task != null ? i.Task.Title : null,
                i.CreatedByUserId,
                CreatedByUserName = i.CreatedByUser.FullName,
                AssignedToUserId = i.Task != null ? (Guid?)i.Task.AssignedToUserId : null,
                AssignedToUserName = i.Task != null && i.Task.AssignedToUser != null
                    ? i.Task.AssignedToUser.FullName
                    : null
            })
            .FirstOrDefaultAsync(ct);

        if (rawIssue == null)
            return null;

        return new IssueDetailsDto(
            rawIssue.Id,
            rawIssue.Title,
            rawIssue.Description,
            rawIssue.ResolutionNote,
            rawIssue.IssueStatus.ToIssueStatusString(),
            rawIssue.IssueStatus,
            rawIssue.IssueType.ToIssueTypeString(),
            rawIssue.IssueType,
            rawIssue.EscalationLevel.ToIssueEscalationLevelString(),
            rawIssue.EscalationLevel,
            rawIssue.TaskId,
            rawIssue.TaskTitle,
            rawIssue.CreatedByUserId,
            rawIssue.CreatedByUserName,
            rawIssue.AssignedToUserId,
            rawIssue.AssignedToUserName
        );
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
                && (!query.EscalationLevel.HasValue || query.EscalationLevel == i.EscalationLevel)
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
