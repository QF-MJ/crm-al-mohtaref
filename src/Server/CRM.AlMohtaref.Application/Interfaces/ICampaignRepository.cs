using CRM.AlMohtaref.Application.Features.Campaigns.Dtos;
using CRM.AlMohtaref.Application.Features.Campaigns.GetCampaignsPage;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface ICampaignRepository
{
    Task<Campaign?> GetByIdAsync(Guid id, CancellationToken ct = default);

    Task<CampaignDto?> GetDtoByIdAsync(Guid id, CancellationToken ct = default);

    Task<bool> ExistsAsync(Guid id, string title, CancellationToken ct = default);

    Task<CampaignsPageDto> GetAllAsync(GetCampaignsPageQuery query, CancellationToken ct = default);

    void Add(Campaign campaign);

    Task<bool> HasLeadsAsync(IEnumerable<Guid> platformCampaignIds, CancellationToken cancellationToken);

    Task<bool> ExistsAsync(Guid id, CancellationToken ct = default);

    Task<int> UpdateStatusAsync(Guid id, CampaignStatus status, CancellationToken ct = default);

    // in-progress campaigns with their sheets and platforms (tracked, used by the import)
    Task<List<Campaign>> GetActiveCampaignsAsync(Guid? campaignId, CancellationToken ct = default);

    // students (out of the given ones) that already have a lead in the campaign
    Task<HashSet<Guid>> GetStudentIdsWithLeadAsync(Guid campaignId, List<Guid> studentIds, CancellationToken ct = default);

    // (campaign, student) pairs that already have a lead - ONE query for all campaigns of the import
    Task<HashSet<(Guid CampaignId, Guid StudentId)>> GetExistingLeadKeysAsync(IReadOnlyCollection<Guid> campaignIds, IReadOnlyCollection<Guid> studentIds, CancellationToken ct = default);}