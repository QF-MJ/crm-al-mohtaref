using CRM.AlMohtaref.Application.Features.Dashboard.GetDashboard;

namespace CRM.AlMohtaref.Api.Contracts.Dashboards;

public sealed record GetDashboardRequest(List<DashboardSection>? Sections, Guid userId, int UtcOffsetMinutes = 180)
{
    public GetDashboardQuery ToQuery() => new(Sections ?? [], userId, UtcOffsetMinutes);
}
