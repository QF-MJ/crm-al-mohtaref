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

    Task AddAsync(Campaign campaign);

    Task<bool> HasLeadsAsync(IEnumerable<Guid> platformCampaignIds, CancellationToken cancellationToken);

    Task<bool> ExistsAsync(Guid id, CancellationToken ct = default);

    Task<int> UpdateStatusAsync(Guid id, CampaignStatus status, CancellationToken ct = default);
}
