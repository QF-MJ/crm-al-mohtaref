using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetLookups;

public sealed record GetLookupsQuery() : IRequest<LookupsDto>;