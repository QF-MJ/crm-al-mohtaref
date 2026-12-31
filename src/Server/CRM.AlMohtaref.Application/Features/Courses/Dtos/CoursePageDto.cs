
using CRM.AlMohtaref.Application.Common.Dtos;

namespace CRM.AlMohtaref.Application.Features.Courses.Dtos
{
    public record CoursePageDto
    {
        public List<CourseItemDTO> courseItems { get; set; } = new();
        public PageDto Page { get; set; } = null!;

    }
}
