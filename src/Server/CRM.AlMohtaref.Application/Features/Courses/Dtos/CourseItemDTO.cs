
namespace CRM.AlMohtaref.Application.Features.Courses.Dtos
{
    public record CourseItemDTO(Guid id, string name, DateTime startTime, DateTime EndTime, int Days, decimal Fees, string WhatsappGroupLink, int MaxCapacity) { }
}
