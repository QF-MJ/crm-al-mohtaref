using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Students;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class EnrollmentRepository(AppDbContext db)
    : IEnrollmentRepository
{
    public async Task UpdatePaymentStatusAsync(Guid campaignTaskId, IEnumerable<Guid> studentIds, PaymentStatus status, CancellationToken ct = default)
    {
        await db.Enrollments
            .Where(c => c.Course.Campaign.TaskId == campaignTaskId && studentIds.Contains(c.StudentId))
            .ExecuteUpdateAsync(c => c.SetProperty(p => p.PaymentStatus, status), ct);
    }

    public async Task<bool> IsExistAsync(Guid studentId, Guid courseId)
    {
        return await db.Enrollments.AnyAsync(e => e.StudentId == studentId && e.CourseId == courseId);
    }

    public async Task<bool> CheckCourseAsync(Guid studentId, Guid courseId)
    {
        return true;     
    }

    public async Task<Guid> Add(Enrollment enrollment)
    {
        await db.Enrollments.AddAsync(enrollment);
        return enrollment.Id;
    }
}
