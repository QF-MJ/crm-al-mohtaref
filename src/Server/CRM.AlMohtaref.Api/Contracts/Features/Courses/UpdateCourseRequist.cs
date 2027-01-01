
using CRM.AlMohtaref.Application.Features.Courses.UpdateCourse;

namespace CRM.AlMohtaref.Api.Contracts.Features.Courses;

public sealed record UpdateCourseRequest(string courseName, DateTime startTime, DateTime endTime,
    decimal fees, Guid trackId, Guid campaignId, int maxCapacity, int Days, string whatsappGroupLink)

{
    public UpdateCourseCommand ToCommand(Guid id) => new(id, courseName, startTime, endTime, fees, trackId, campaignId, maxCapacity, Days, whatsappGroupLink);
}
