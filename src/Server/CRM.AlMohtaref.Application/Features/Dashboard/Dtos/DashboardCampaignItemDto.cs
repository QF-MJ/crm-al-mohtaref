using CRM.AlMohtaref.Application.Common.Extensions;

namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public record DashboardCampaignItemDto(Guid Id, string Title, string TrackName, decimal? Budget, int LeadsCount, int ConvertedCount)
{
    public decimal ConversionPercentage => ConvertedCount.ToPercentageOf(LeadsCount);
}
