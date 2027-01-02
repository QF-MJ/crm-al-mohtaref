using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Features.Lookups.GetTags;
using CRM.AlMohtaref.Application.Features.Lookups.Queries.GetCampaigns;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface ILookupRepository
{
    Task<LookupItemDto?> GetDepartmentByIdAsync(Guid id, CancellationToken ct = default);

    Task<LookupPageDto> GetCampaignsAsync(GetCampaignsQuery query, CancellationToken ct = default);

    Task<LookupPageDto> GetTagsAsync(GetTagsQuery query, CancellationToken ct = default);

    Task<LookupsDto> GetAllLookupsAsync(CancellationToken cancellationToken = default);

    Task<IEnumerable<LookupItemDto>> GetUsersByManagerIdAsync(Guid managerId, Guid? departmentId, CancellationToken ct = default);

    Task<IEnumerable<LookupCourseDto>> GetCoursesByCampaignIdAsync(Guid campaignId, CancellationToken ct = default);

}
