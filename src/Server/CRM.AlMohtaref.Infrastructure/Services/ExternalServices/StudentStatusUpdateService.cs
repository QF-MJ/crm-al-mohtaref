using CRM.AlMohtaref.Application.Common.Interfaces.Services;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Common.Services;

public sealed class StudentStatusUpdateService(
    ICampaignLeadRepository campaignLeadRepository,
    IEnrollmentRepository enrollmentRepository) : IStudentStatusUpdateService
{
    public Task UpdateStatusByTaskTypeAsync(Guid campaignTaskId, IEnumerable<Guid> studentIds, TaskType taskType, CancellationToken ct = default) => taskType switch
        {
            TaskType.Contact => campaignLeadRepository.UpdateContactStatusAsync(
                campaignTaskId,
                studentIds,
                ContactStatus.Contacting,
                ct),

            TaskType.Placement => campaignLeadRepository.UpdateLeadsStatusAsync(
                campaignTaskId,
                studentIds,
                LeadStatus.Assigned,
                ct),

            TaskType.Payment => enrollmentRepository.UpdatePaymentStatusAsync(
                campaignTaskId,
                studentIds,
                PaymentStatus.PendingRemainingPayment,
                ct),

            _ => Task.CompletedTask
        };
}
