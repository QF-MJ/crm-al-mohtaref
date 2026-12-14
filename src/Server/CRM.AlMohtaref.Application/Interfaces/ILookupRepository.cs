using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Domain.Entities.Tasks;

namespace CRM.AlMohtaref.Application.Interfaces
{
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
    }
}
