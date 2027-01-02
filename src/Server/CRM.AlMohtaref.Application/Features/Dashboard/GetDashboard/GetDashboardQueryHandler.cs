using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Dashboard.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Dashboard.GetDashboard;

public sealed class GetDashboardQueryHandler(IDashboardRepository dashboardRepository, ICurrentUserService currentUser)
    : IOwnershipChecker<GetDashboardQuery>, IRequestHandler<GetDashboardQuery, DashboardDetailDto>
{
    public async Task<DashboardDetailDto> Handle(GetDashboardQuery request, CancellationToken ct)
    {
        if (!await IsOwnerAsync(request, ct))
        {
            throw new ForbiddenException("ليس لديك صلاحية للوصول إلى أحد الأقسام المطلوبة");
        }

        return await dashboardRepository.GetDetailAsync(request, ct)
            ?? throw new NotFoundException("تعذر العثور على بيانات لوحة التحكم");
    }


    public Task<bool> IsOwnerAsync(GetDashboardQuery request, CancellationToken ct)
    {
        if (currentUser.UserId != request.UserId)
            return Task.FromResult(false);

        if (currentUser.IsAdministrationManager())
            return Task.FromResult(true);

        foreach (var section in request.Sections)
        {
            bool allowed = section switch
            {
                DashboardSection.MyTaskSummary or
                DashboardSection.MyWeekTasks or
                DashboardSection.MyUpcomingTasks or
                DashboardSection.MyTaskDistribution => true,

                DashboardSection.ActiveCampaigns =>
                    currentUser.IsDepartmentMember("التسويق") ||
                    currentUser.IsDepartmentManager("المبيعات"),

                DashboardSection.CustomerServiceOverview =>
                    currentUser.IsDepartmentManager("خدمة العملاء"),

                DashboardSection.SalesOverview =>
                    currentUser.IsDepartmentManager("المبيعات"),

                DashboardSection.CampaignsOverview =>
                    currentUser.IsDepartmentMember("التسويق") ||
                    currentUser.IsDepartmentManager("المبيعات"),

                DashboardSection.CoursesOverview =>
                    currentUser.IsDepartmentMember("المبيعات") ||
                    currentUser.IsDepartmentMember("التوجيه الأكاديمي"),

                DashboardSection.TeamTasksOverview => false,

                _ => false
            };

            if (!allowed)
                return Task.FromResult(false);
        }

        return Task.FromResult(true);
    }
}