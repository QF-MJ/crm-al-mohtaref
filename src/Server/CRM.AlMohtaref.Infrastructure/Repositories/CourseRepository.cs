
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

        public async Task Add(Course course , CancellationToken cancellationToken)
        {
            await db.Courses.AddAsync(course , cancellationToken);
        }
    }
}
