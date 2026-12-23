using CRM.AlMohtaref.Api.Contracts.Common;
using CRM.AlMohtaref.Application.Features.Issues.GetIssues;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Api.Contracts.Features.Issues;

public sealed record GetIssuesRequest(string? Title = null, IssueStatus? Status = null, DateTime? StartTime = null,
    DateTime? EndTime = null, Guid? AssignedToUserId = null, Guid? CreatedByUserId = null, 
    IssueType? IssueType = null, string? ContactName = null)
    : PagedRequest
{
    public GetIssuesQuery ToQuery() => new(
        AssignedToUserId,
        CreatedByUserId,
        PageNumber,
        Title,
        Status,
        StartTime,
        EndTime,
        IssueType,
        ContactName
    );
}
