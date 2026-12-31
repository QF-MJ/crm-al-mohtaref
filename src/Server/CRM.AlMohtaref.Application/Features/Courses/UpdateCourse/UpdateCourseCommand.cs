using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Courses.UpdateCourse
{
    [AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
    [AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
    public sealed record UpdateCourseCommand(
        Guid Id,
        string Name,
        DateTime StartTime,
        DateTime EndTime,
        decimal Fees,
        Guid TrackId,
        Guid CampaignId,
        int MaxCapacity,
        int Days,
        string WhatsappGroupLink
    ) : IRequest
    { }
}