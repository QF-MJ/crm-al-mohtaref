using CRM.AlMohtaref.Application.Features.Lookups.Dtos;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface ILookupRepository
{
    Task<IEnumerable<LookupItemDto>> GetDepartmentsAsync(CancellationToken ct = default);

    Task<LookupItemDto?> GetDepartmentByIdAsync(Guid id, CancellationToken ct = default);

    Task<IEnumerable<LookupItemDto>> GetTracksAsync(CancellationToken ct = default);
    
    Task<IEnumerable<LookupItemDto>> GetCampaignsAsync(CancellationToken ct = default);

    Task<IEnumerable<LookupItemDto>> GetTagsAsync(CancellationToken ct = default);

    Task<IEnumerable<LookupItemDto>> GetIssuesAsync(CancellationToken ct = default);

    Task<IEnumerable<LookupItemDto>> GetPlatformsAsync(CancellationToken ct = default);

    Task<IEnumerable<LookupFieldDto>> GetFieldsAsync(CancellationToken ct = default);


    Task<IEnumerable<LookupItemDto>> GetUsersByManagerIdAsync(Guid managerId, CancellationToken ct = default);

    Task<IEnumerable<LookupCourseDto>> GetCoursesByCampaignIdAsync(Guid campaignId, CancellationToken ct = default);

}
