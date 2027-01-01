
using CRM.AlMohtaref.Application.Features.Courses.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Courses.GetCoursesPage
{
    public class GetCoursesPagesQueryHandler(ICourseRepository courseRepository) : IRequestHandler<GetCoursesPageQuery, CoursePageDto>
    {
        public async Task<CoursePageDto> Handle(GetCoursesPageQuery request, CancellationToken cancellationToken)
        {
            return await courseRepository.GetCoursesPageAsync(request, cancellationToken);
        }  
    }
}
