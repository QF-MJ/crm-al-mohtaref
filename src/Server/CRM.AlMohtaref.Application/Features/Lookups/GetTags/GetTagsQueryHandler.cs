using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Features.Lookups.GetTags;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Lookups.Queries.GetTags;

public sealed class GetTagsQueryHandler(ILookupRepository lookupRepository)
    : IRequestHandler<GetTagsQuery, LookupPageDto>
{
    public async Task<LookupPageDto> Handle(GetTagsQuery request, CancellationToken cancellationToken)
    {
        return await lookupRepository.GetTagsAsync(request, cancellationToken);
    }
}
