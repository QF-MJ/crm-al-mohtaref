using CRM.AlMohtaref.Application.Interfaces.Repositories;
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
}
