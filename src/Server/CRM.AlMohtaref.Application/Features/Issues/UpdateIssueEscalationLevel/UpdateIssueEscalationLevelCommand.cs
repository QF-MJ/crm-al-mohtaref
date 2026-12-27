using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;


[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Manager, Department = "خدمة العملاء")]
[AuthorizePermissions(Role = Role.Employee, Department = "خدمة العملاء")]
public record UpdateIssueEscalationLevelCommand(
    Guid Id,
    IssueEscalationLevel EscalationLevel
) : IRequest;