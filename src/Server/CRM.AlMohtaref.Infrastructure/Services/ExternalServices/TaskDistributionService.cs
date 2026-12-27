using CRM.AlMohtaref.Application.Features.Contacts.Dtos;
using CRM.AlMohtaref.Application.Features.Tasks.DistributeContacts;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Enums;

using TaskEntity = CRM.AlMohtaref.Domain.Entities.Tasks.Task;
using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Infrastructure.Services.ExternalServices;

public class TaskDistributionService 
    : ITaskDistributionService
{
    public List<TaskEntity> CreateTasks(List<ContactItemDto> contacts, List<Guid> assigneeIds,
        List<TaskTimeSlotCommand> timeSlots, string title, string? description,
        TaskType type, Guid creatorId, Guid? parentTaskId)
    {
        var tasks = new List<TaskEntity>();

        for (int e = 0; e < assigneeIds.Count; e++)
        {
            var employeeContacts = contacts.Where((_, i) => i % assigneeIds.Count == e).ToList();

            for (int s = 0; s < timeSlots.Count; s++)
            {
                var slotContacts = employeeContacts.Where((_, i) => i % timeSlots.Count == s).ToList();
                if (slotContacts.Count == 0)
                    continue;

                var slot = timeSlots[s];

                var mainTask = TaskEntity.Create(title, description, type, TaskStatus.Pending,
                    slot.StartTime, slot.EndTime, creatorId, assigneeIds[e], parentTaskId);
                tasks.Add(mainTask);

                foreach (var contact in slotContacts)
                {
                    var subTask = TaskEntity.Create(title, description, TaskType.SubTask, TaskStatus.Pending,
                        slot.StartTime, slot.EndTime, creatorId, assigneeIds[e], mainTask.Id);

                    subTask.AddStudents(contact.Students.Select(st => st.Id).ToList());
                    tasks.Add(subTask);
                }
            }
        }

        return tasks;
    }
}