using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface IEnrollmentRepository
{
    Task UpdatePaymentStatusAsync(Guid campaignTaskId, IEnumerable<Guid> studentIds, PaymentStatus status, CancellationToken cancellationToken = default);
}
