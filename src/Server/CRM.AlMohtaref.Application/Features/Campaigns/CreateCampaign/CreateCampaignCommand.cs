using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.CreateCampaign;

[AuthorizePermissions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Manager , Department = "الإدارة")]

public record CreateCampaignCommand(
    string Title,
    string Description,
    Guid TrackId,
    decimal Budget,
    List<Guid> PlatformIds
) : IRequest<Guid>;
