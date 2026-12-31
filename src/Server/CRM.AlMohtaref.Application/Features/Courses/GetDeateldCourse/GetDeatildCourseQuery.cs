
using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Features.Courses.Dtos;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Courses.GetDeateldCourse
{
    [AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
    [AuthorizePermissions(Role = Role.Employee, Department = "المبيعات")]
    [AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
    public sealed record GetDeatildCourseQuery(Guid Id) : IRequest<CourseDTO>{}
}
