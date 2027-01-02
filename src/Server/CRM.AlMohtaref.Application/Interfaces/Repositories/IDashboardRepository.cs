using CRM.AlMohtaref.Application.Features.Dashboard.Dtos;
using CRM.AlMohtaref.Application.Features.Dashboard.GetDashboard;
using CRM.AlMohtaref.Application.Interfaces.Common;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface IDashboardRepository :
    IGetDetailRepository<DashboardDetailDto, GetDashboardQuery>
{
}