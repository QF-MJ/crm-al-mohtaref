
using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.UpdateSpreatsheet;

[AuthorizePermisions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermisions(Role = Role.Manager, Department = "الإدارة")]
public sealed record UpdateSpreatsheetCommand(Guid CampaignId , string Url) : IRequest;

