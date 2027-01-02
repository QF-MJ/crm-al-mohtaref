using System.Text.Json.Serialization;

namespace CRM.AlMohtaref.Application.Features.Dashboard.GetDashboard;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum DashboardSection
{
    MyTaskSummary,
    MyWeekTasks,
    MyUpcomingTasks,
    MyTaskDistribution,
    ActiveCampaigns,
    CustomerServiceOverview,
    SalesOverview,
    CampaignsOverview,
    CoursesOverview,
    TeamTasksOverview
}