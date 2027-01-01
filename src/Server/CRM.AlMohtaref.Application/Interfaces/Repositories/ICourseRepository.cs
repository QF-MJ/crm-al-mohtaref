using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using CRM.AlMohtaref.Application.Features.Courses.Dtos;
using CRM.AlMohtaref.Application.Features.Courses.GetCoursesPage;
using CRM.AlMohtaref.Domain.Entities.Students;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories
{
    public interface ICourseRepository
    {
        Task<bool> IsExistAsync(string name , Guid campaignId , CancellationToken cancellationToken);

       // Task<bool> IsExistAsync(Guid Id, CancellationToken cancellationToken);

        Task<CourseDTO> GetCourseDTOById(Guid id, CancellationToken cancellationToken);

        Task<Course> GetById(Guid id, CancellationToken cancellationToken);

        Task<CoursePageDto> GetCoursesPageAsync(GetCoursesPageQuery request, CancellationToken cancellationToken);

        Task Add(Course course, CancellationToken cancellationToken);
    }
}
