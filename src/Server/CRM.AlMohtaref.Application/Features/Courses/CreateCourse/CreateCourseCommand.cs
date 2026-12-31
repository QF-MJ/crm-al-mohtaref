using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Courses.CreateCourse
{

    [AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
    [AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
    public sealed record CreateCourseCommand(
        string Name,
        DateTime StartTime,
        DateTime EndTime,
        decimal Fees,
        Guid TrackId,
        Guid campaignId,
        int MaxCapacity,
        int Days,
        string WhatsappGroupLink
    ) : IRequest<Guid>
    { }
}
