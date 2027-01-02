using CRM.AlMohtaref.Application.Common.Extensions;

namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public record PlatformLeadsDto(string Platform, int LeadsCount, int ConvertedCount)
{
    public decimal ConversionPercentage => ConvertedCount.ToPercentageOf(LeadsCount);
}
