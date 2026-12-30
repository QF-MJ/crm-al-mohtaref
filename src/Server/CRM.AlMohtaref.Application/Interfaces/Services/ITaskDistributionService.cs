using CRM.AlMohtaref.Application.Features.Contacts.Dtos;
using CRM.AlMohtaref.Application.Features.Tasks.DistributeContacts;
using CRM.AlMohtaref.Domain.Enums;

using TaskEntity = CRM.AlMohtaref.Domain.Entities.Tasks.Task;

namespace CRM.AlMohtaref.Application.Interfaces.Services;

public interface ITaskDistributionService
{
    List<TaskEntity> CreateTasks(
        List<ContactItemDto> contacts,
        List<Guid> assigneeIds,
        List<TaskTimeSlotCommand> timeSlots,
        string title,
        string? description,
        TaskType type,
        Guid creatorId,
        Guid? parentTaskId
    );
}
