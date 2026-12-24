using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Students;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class StudentRepository(AppDbContext db)
    : IStudentRepository
{
    public async Task<Student?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        return await db.Students
            .Where(s => s.Id == id)
            .Include(s => s.StudentTags)
            .FirstOrDefaultAsync(ct);
    }
}
