using CRM.AlMohtaref.Application.Features.Courses.CreateCourse;

namespace CRM.AlMohtaref.Api.Contracts.Features.Enrollments;

public sealed record CreateCourseRequest(string courseName, DateTime startTime, DateTime endTime,
    decimal fees, Guid trackId, Guid campaignId, int maxCapicity , int Days , string whatsappGroupLink, CancellationToken cancellationToken)
    
{
    public CreateCourseCommand ToCommand() => new(courseName , startTime , endTime , fees , trackId , campaignId , maxCapicity , Days , whatsappGroupLink);
}
