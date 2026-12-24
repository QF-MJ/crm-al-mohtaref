using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Common.Queries;
using CRM.AlMohtaref.Application.Features.Issues.Dtos;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Issues.GetIssues;

[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Manager, Department = "خدمة العملاء")]
[AuthorizePermissions(Role = Role.Employee, Department = "خدمة العملاء")]
public sealed record GetIssuesQuery(
    Guid? AssignedToUserId = null,
    Guid? CreatedByUserId = null,
    int PageNumber = 1,
    string? Title = null,
    IssueStatus? IssueStatus = null,
    DateTime? StartTime = null,
    DateTime? EndTime = null,
    IssueType? IssueType = null,
    string? ContactName = null,
    IssueEscalationLevel? EscalationLevel = null
) : PagedQuery(PageNumber), IRequest<IssuesPageDto>;
