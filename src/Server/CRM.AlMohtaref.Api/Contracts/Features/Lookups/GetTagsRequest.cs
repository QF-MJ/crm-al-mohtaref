using CRM.AlMohtaref.Api.Contracts.Common;
using CRM.AlMohtaref.Application.Features.Lookups.GetTags;
using CRM.AlMohtaref.Application.Features.Lookups.Queries.GetTags;

namespace CRM.AlMohtaref.Api.Contracts.Features.Lookups;

public sealed record GetTagsRequest(string? Name) : PagedRequest
{
    public GetTagsQuery ToQuery() => new(Name, PageNumber);
}
