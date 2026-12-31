using MediatR;

namespace CRM.AlMohtaref.Application.Features.Courses.UpdateCourse
{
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