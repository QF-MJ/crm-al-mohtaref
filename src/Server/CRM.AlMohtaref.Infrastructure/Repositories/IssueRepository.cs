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
                i.TaskId,
                TaskTitle = i.Task.Title,
                i.CreatedByUserId,
                CreatedByUserName = i.CreatedByUser.FullName,
                AssignedToUserId = (Guid?)i.Task.AssignedToUserId,
                AssignedToUserName = i.Task.AssignedToUser != null ? i.Task.AssignedToUser.FullName : null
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

        var rawIssues = await db.Issues
            .AsNoTracking()
            .Where(i => (!query.CreatedByUserId.HasValue || query.CreatedByUserId == i.CreatedByUserId)
                && (!query.AssignedToUserId.HasValue || query.AssignedToUserId == i.Task.AssignedToUserId)
                && (!query.IssueStatus.HasValue || query.IssueStatus == i.IssueStatus)
                && (string.IsNullOrWhiteSpace(query.Title) || i.Title.Contains(query.Title.Trim()))
                && (!query.StartTime.HasValue || i.Task.StartTime >= query.StartTime.Value)
                && (!query.EndTime.HasValue || i.Task.EndTime <= query.EndTime.Value))
            .OrderByDescending(i => i.Task.EndTime)
            .ThenBy(i => i.Id)
            .Skip((query.PageNumber - 1) * PaginationSettings.PageSize)
            .Take(PaginationSettings.PageSize + 1)
            .Select(i => new
            {
                i.Id,
                i.Title,
                i.IssueStatus,
                i.Task.EndTime,
                i.Task.AssignedToUser.FullName
            })
            .ToListAsync(ct);

        if (rawIssues.Count > PaginationSettings.PageSize)
        {
            page.HasNextPage = true;
            rawIssues.RemoveAt(rawIssues.Count - 1);
        }

        var issues = rawIssues
            .Select(i => new IssueDto(i.Id, i.Title, i.IssueStatus.ToIssueStatusString(), i.EndTime, i.FullName))
            .ToList();

        return new IssuesPageDto(page, issues);
    }

}
