using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.UpdateLeadStatus;


[AuthorizePermisions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermisions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermisions(Role = Role.Employee, Department = "المبيعات")]

public record UpdateLeadStatusCommand(Guid Id, LeadStatus Status) : IRequest;
