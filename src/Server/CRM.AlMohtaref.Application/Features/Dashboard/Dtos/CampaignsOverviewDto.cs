using CRM.AlMohtaref.Application.Common.Extensions;

namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public class CampaignsOverviewDto
{
    public int CampaignsCount { get; set; }

    public List<KeyCountDto> CampaignsByStatus { get; set; } = [];

    public decimal TotalBudget { get; set; }

    public int LeadsCount { get; set; }

    public int ConvertedLeadsCount { get; set; }

    public decimal ConversionPercentage => ConvertedLeadsCount.ToPercentageOf(LeadsCount);

    public decimal CostPerLead { get; set; }

    public List<KeyCountDto> LeadsByStatus { get; set; } = [];

    public List<KeyCountDto> LeadsByContactStatus { get; set; } = [];

    public List<PlatformLeadsDto> LeadsByPlatform { get; set; } = [];
}
