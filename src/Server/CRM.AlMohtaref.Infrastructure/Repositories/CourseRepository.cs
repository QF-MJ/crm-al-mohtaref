
using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Features.Courses.Dtos;
using CRM.AlMohtaref.Application.Features.Courses.GetCoursesPage;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Students;
using CRM.AlMohtaref.Infrastructure.Data;
using CRM.AlMohtaref.Infrastructure.Services.ExternalServices;
using Microsoft.EntityFrameworkCore;
using static Microsoft.EntityFrameworkCore.DbLoggerCategory;

namespace CRM.AlMohtaref.Infrastructure.Repositories
{
    public class CourseRepository(AppDbContext db) : ICourseRepository
    {
        public async Task<bool> IsExistAsync(string Name , Guid campaignId , CancellationToken cancellationToken)
        {
            return await db.Courses.AnyAsync(c => c.Name == Name && c.CampaignId == campaignId, cancellationToken);
        }

        public async Task<Course?> GetById(Guid id, CancellationToken cancellationToken)
        {
            return await db.Courses.FirstOrDefaultAsync(c => c.Id == id, cancellationToken);
        }

        public async Task<CourseDTO?> GetCourseDTOById(
         Guid id,
         CancellationToken cancellationToken)
        {
            return await db.Courses
                .AsNoTracking()
                .Where(c => c.Id == id)
                .Select(c => new CourseDTO(
                    c.Id,
                    c.Name,
                    c.StartTime,
                    c.EndTime,
                    new TrackDto(c.Track.Id, c.Track.Name),
                    new CampaignDto(c.Campaign.Id, c.Campaign.Title),
                    c.MaxCapacity,
                    c.Days,
                    c.WhatsappGroupLink,
                    c.Fees,
                    c.Enrollments.Count()
                ))
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<CoursePageDto> GetCoursesPageAsync(GetCoursesPageQuery request,
      CancellationToken cancellationToken)
        {

            PageDto page = new PageDto(request.PageNumber, false);

            var courseItems = await db.Courses
                .AsNoTracking()
                .Where(c =>( request.Name == null || c.Name.Contains(request.Name)) &&
                (request.IsFinished == null || (request.IsFinished.Value ? DateTime.UtcNow > c.EndTime : DateTime.UtcNow < c.EndTime)) &&
                (request.Days == null || (c.Days & request.Days) == c.Days) &&
                (request.IsGoingOn == null || (request.IsGoingOn.Value ? DateTime.UtcNow >= c.StartTime && DateTime.UtcNow <= c.EndTime : !(DateTime.UtcNow >= c.StartTime && DateTime.UtcNow <= c.EndTime))))
                .OrderBy(c => c.Id)
                .Skip((request.PageNumber - 1) * PaginationSettings.PageSize)
                .Take(PaginationSettings.PageSize + 1)
                .Select(c => new CourseItemDTO(
                    c.Id,
                    c.Name,
                    c.StartTime,
                    c.EndTime,
                    c.Days,
                    c.Fees,
                    c.WhatsappGroupLink,
                    c.MaxCapacity
                ))
                .ToListAsync(cancellationToken);

            if (courseItems.Count > PaginationSettings.PageSize)
            {
                page.HasNextPage = true;
                courseItems.RemoveAt(courseItems.Count - 1);
            }

            return new CoursePageDto
            {
                courseItems = courseItems,
                Page = page
            };
        }

        public async Task Add(Course course , CancellationToken cancellationToken)
        {
            await db.Courses.AddAsync(course , cancellationToken);
        }
    }
}
