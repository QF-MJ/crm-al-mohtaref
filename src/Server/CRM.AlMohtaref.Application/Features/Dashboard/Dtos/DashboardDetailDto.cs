using System.Text.Json.Serialization;

namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public class DashboardDetailDto
{
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public MyTaskSummaryDto? MyTaskSummary { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public MyWeekTasksDto? MyWeekTasks { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<DashboardTaskItemDto>? MyUpcomingTasks { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public MyTaskDistributionDto? MyTaskDistribution { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public ActiveCampaignsDto? ActiveCampaigns { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public DashboardCustomerServiceDto? CustomerServiceOverview { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public DashboardSalesDto? SalesOverview { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public CampaignsOverviewDto? CampaignsOverview { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public CoursesOverviewDto? CoursesOverview { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public TeamTasksOverviewDto? TeamTasksOverview { get; set; }
}