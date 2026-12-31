
using CRM.AlMohtaref.Application.Features.Courses.UpdateCourse;

namespace CRM.AlMohtaref.Api.Contracts.Features.Enrollments;

public sealed record UpdateCourseRequest(string courseName, DateTime startTime, DateTime endTime,
    decimal fees, Guid trackId, Guid campaignId, int maxCapicity, int Days, string whatsappGroupLink, CancellationToken cancellationToken)

{
    public UpdateCourseCommand ToCommand(Guid id) => new(id, courseName, startTime, endTime, fees, trackId, campaignId, maxCapicity, Days, whatsappGroupLink);
}
