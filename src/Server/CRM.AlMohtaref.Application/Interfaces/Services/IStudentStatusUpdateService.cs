using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Common.Interfaces.Services;

public interface IStudentStatusUpdateService
{
    Task UpdateStatusByTaskTypeAsync(Guid campaignTaskId, IEnumerable<Guid> studentIds, TaskType taskType, CancellationToken ct = default);
}
