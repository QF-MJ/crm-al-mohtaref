using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns;

[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
public record UpdateCampaignStatusCommand(
    Guid Id,
    CampaignStatus Status
) : IRequest;
