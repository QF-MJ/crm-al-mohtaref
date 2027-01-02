using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Lookups.Queries.GetCampaigns;

public sealed record GetCampaignsQuery(string? Title, CampaignStatus? Status, int PageNumber = 1) : IRequest<LookupPageDto>;
