using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Features.Tasks.CreateTask;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Issues.CreateIssue;

[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Manager, Department = "خدمة العملاء")]
[AuthorizePermissions(Role = Role.Employee, Department = "خدمة العملاء")]
public sealed record CreateIssueCommand(
    string Title,
    string? Description,
    IssueType IssueType,
    DateTime StartTime,
    DateTime EndTime,
    Guid AssignedToUserId,
    List<CreateSubTaskItemCommand>? SubTasks = null
) : IRequest<Guid>;
