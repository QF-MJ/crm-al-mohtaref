
using CRM.AlMohtaref.Application.Features.Courses.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Students;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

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

        public async Task<CoursePageDto> GetCoursesPageAsync(
      CancellationToken cancellationToken)
        {
            var courseItems = await db.Courses
                .AsNoTracking()
                .Select(c => new CourseItemDTO(
                    c.Id,
                    c.Name,
                    c.StartTime,
                    c.Days
                ))
                .ToListAsync(cancellationToken);

            return new CoursePageDto
            {
                courseItems = courseItems
            };
        }

        public async Task Add(Course course , CancellationToken cancellationToken)
        {
            await db.Courses.AddAsync(course , cancellationToken);
        }
    }
}
