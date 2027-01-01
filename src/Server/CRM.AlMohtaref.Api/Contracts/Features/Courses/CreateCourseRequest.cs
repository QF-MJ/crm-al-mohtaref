using CRM.AlMohtaref.Application.Features.Courses.CreateCourse;

namespace CRM.AlMohtaref.Api.Contracts.Features.Courses;

public sealed record CreateCourseRequest(string courseName, DateTime startTime, DateTime endTime,
    decimal fees, Guid trackId, Guid campaignId, int maxCapacity , int Days , string whatsappGroupLink)
    
{
    public CreateCourseCommand ToCommand() => new(courseName , startTime , endTime , fees , trackId , campaignId , maxCapacity , Days , whatsappGroupLink);
}
