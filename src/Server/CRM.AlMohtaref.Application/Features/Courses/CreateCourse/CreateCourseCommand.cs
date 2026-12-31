using MediatR;

namespace CRM.AlMohtaref.Application.Features.Courses.CreateCourse
{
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
