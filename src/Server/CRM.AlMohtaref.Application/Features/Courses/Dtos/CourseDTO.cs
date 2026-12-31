
namespace CRM.AlMohtaref.Application.Features.Courses.Dtos
{
    public record CourseDTO(
        
        Guid CourseId,
        string Name,
        DateTime StartTime,
        DateTime EndTime,
        TrackDto TrackDto,
        CampaignDto CampaignDto,
        int MaxCapicity,
        int Days,
        string WhatsappGroupLink,
        decimal Fees,
        int RegisteredStudentsCount
        )
    { }
    
}
