using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Issues.UpdateIssueResolutionNote;

[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Manager, Department = "خدمة العملاء")]
[AuthorizePermissions(Role = Role.Employee, Department = "خدمة العملاء")]
public sealed record UpdateIssueResolutionNoteCommand(
    Guid Id,
    string? ResolutionNote
) : IRequest;
