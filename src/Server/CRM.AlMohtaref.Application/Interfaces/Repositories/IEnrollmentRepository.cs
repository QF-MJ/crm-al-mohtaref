using CRM.AlMohtaref.Domain.Entities.Students;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface IEnrollmentRepository
{
    Task UpdatePaymentStatusAsync(Guid campaignTaskId, IEnumerable<Guid> studentIds, PaymentStatus status, CancellationToken cancellationToken = default);

    public Task<bool> IsExistAsync(Guid studentId, Guid courseId);

    public Task<bool> CheckCourseAsync(Guid studentId, Guid courseId);

    public Task<Guid> Add(Enrollment enrollment);
}
