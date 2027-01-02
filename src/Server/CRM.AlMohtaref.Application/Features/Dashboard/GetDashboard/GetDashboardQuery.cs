using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Features.Dashboard.Dtos;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Dashboard.GetDashboard;

[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Employee, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Employee, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Employee, Department = "خدمة العملاء")]
[AuthorizePermissions(Role = Role.Manager, Department = "خدمة العملاء")]
[AuthorizePermissions(Role = Role.Employee, Department = "التوجيه الأكاديمي")]
[AuthorizePermissions(Role = Role.Manager, Department = "التوجيه الأكاديمي")]
public sealed record GetDashboardQuery(
    List<DashboardSection> Sections,
    Guid UserId,
    int UtcOffsetMinutes = 180
) : IRequest<DashboardDetailDto>;