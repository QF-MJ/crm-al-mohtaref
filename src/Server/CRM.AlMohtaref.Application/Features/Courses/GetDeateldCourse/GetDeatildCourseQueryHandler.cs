using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Courses.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Courses.GetDeateldCourse
{
    public class GetDeatildCourseQueryHandler(ICourseRepository courseRepository) : IRequestHandler<GetDeatildCourseQuery, CourseDTO>
    {
        public async Task<CourseDTO> Handle(GetDeatildCourseQuery request, CancellationToken cancellationToken)
        {
            CourseDTO courseDTO = await courseRepository.GetCourseDTOById(request.Id, cancellationToken);

            if (courseDTO == null)
            {
                throw new NotFoundException("الكورس غير موجود");
            }

            return courseDTO;
        }
    }
}
