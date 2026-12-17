using CRM.AlMohtaref.Application.Features.Campaigns.Dtos;
using CRM.AlMohtaref.Application.Features.Campaigns.GetCampaignsPage;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface ICampaignRepository :
    IAddRepository<Campaign>,
    IGetByIdRepository<Campaign, Guid>,
    IGetDetailRepository<CampaignDto, Guid>,
    IExistsRepository<Campaign, Guid>,
    ISearchRepository<GetCampaignsPageQuery, CampaignsPageDto>,
    IUpdateStatusRepository<Campaign, Guid, CampaignStatus>
{
    Task<bool> ExistsAsync(Guid id, string title, CancellationToken ct = default);

    Task<bool> HasLeadsAsync(IEnumerable<Guid> platformCampaignIds, CancellationToken ct = default);

    Task<List<Campaign>> GetActiveCampaignsAsync(Guid? campaignId, CancellationToken ct = default);

    Task<HashSet<Guid>> GetStudentIdsWithLeadAsync(Guid campaignId, List<Guid> studentIds, CancellationToken ct = default);

    Task<HashSet<(Guid CampaignId, Guid StudentId)>> GetExistingLeadKeysAsync(IReadOnlyCollection<Guid> campaignIds, IReadOnlyCollection<Guid> studentIds, CancellationToken ct = default);
}
