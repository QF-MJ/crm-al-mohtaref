using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetLookups;

public class GetLookupsQueryHandler(ILookupRepository lookup) 
    : IRequestHandler<GetLookupsQuery, LookupsDto>
{
    public async Task<LookupsDto> Handle(GetLookupsQuery request, CancellationToken cancellationToken)
    {
        LookupsDto lookupsDto = new();

        var includes = request.Include?.ToHashSet();

        if (includes.Contains(LookupType.Departments))
            lookupsDto.Departments = await lookup.GetDepartmentsAsync(cancellationToken);

        if (includes.Contains(LookupType.Tracks))
            lookupsDto.Tracks = await lookup.GetTracksAsync(cancellationToken);

        if (includes.Contains(LookupType.Tags))
            lookupsDto.Tags = await lookup.GetTagsAsync(cancellationToken);

        if (includes.Contains(LookupType.Campaigns))
            lookupsDto.Campaigns = await lookup.GetCampaignsAsync(cancellationToken);

        if (includes.Contains(LookupType.Issues))
            lookupsDto.Issues = await lookup.GetIssuesAsync(cancellationToken);

        if (includes.Contains(LookupType.Platforms))
            lookupsDto.Platforms = await lookup.GetPlatformsAsync(cancellationToken);

        if (includes.Contains(LookupType.Fields))
            lookupsDto.Fields = await lookup.GetFieldsAsync(cancellationToken);


        return lookupsDto;
    }
}
