using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetTags;

public sealed record GetTagsQuery(string? Name, int PageNumber = 1) : IRequest<LookupPageDto>;
