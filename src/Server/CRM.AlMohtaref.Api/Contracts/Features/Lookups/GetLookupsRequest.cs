using CRM.AlMohtaref.Application.Features.Lookups;
using CRM.AlMohtaref.Application.Features.Lookups.GetLookups;

namespace CRM.AlMohtaref.Api.Contracts.Features.Lookups;

public sealed record GetLookupsRequest(List<LookupType>? Include = null)
{
    public GetLookupsQuery ToQuery() => new(Include);
}