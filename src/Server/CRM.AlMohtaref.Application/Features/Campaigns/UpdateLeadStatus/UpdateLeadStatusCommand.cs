using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.UpdateLeadStatus;


[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Employee, Department = "المبيعات")]

public record UpdateLeadStatusCommand(Guid Id, LeadStatus Status) : IRequest;
