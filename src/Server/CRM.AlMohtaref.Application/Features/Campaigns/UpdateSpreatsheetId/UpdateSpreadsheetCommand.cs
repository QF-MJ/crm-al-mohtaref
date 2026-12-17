using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.UpdateSpreatsheetId;

[AuthorizePermissions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
public sealed record UpdateSpreadsheetCommand(Guid CampaignId , string Url) : IRequest;

