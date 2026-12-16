using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns;

[AuthorizePermissions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]

public record UpdateCampaignCommand(
    Guid Id,
    string Title,
    string Description,
    Guid TrackId,
    decimal Budget,
    List<Guid> PlatformIds
) : IRequest;
