using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Common.Queries;
using CRM.AlMohtaref.Application.Features.Courses.Dtos;
using CRM.AlMohtaref.Application.Features.Users.Dtos;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;


namespace CRM.AlMohtaref.Application.Features.Courses.GetCoursesPage
{


    [AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
    [AuthorizePermissions(Role = Role.Employee, Department = "المبيعات")]
    [AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]

    public sealed record GetCoursesPageQuery(
    int PageNumber = 1,
    string? Name = null,
    int? Days = null,
    bool? HasCapacity = null,
    bool? IsFinished = null,
    bool? IsGoingOn = null) : PagedQuery(PageNumber), IRequest<CoursePageDto>;

}
