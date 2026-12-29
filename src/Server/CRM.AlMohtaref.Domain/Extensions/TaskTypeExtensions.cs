using CRM.AlMohtaref.Domain.Enums; 

namespace CRM.AlMohtaref.Domain.Extensions;

public static class TaskTypeExtensions
{
    public static bool IsOperationalTask(this TaskType type) =>
        type is TaskType.Contact
            or TaskType.Payment
            or TaskType.Placement;

    public static bool CanHaveSubTasks(this TaskType type) =>
        type is TaskType.Issue
            or TaskType.Contact
            or TaskType.Payment
            or TaskType.Placement;

    public static LeadStatus? ToLeadStatus(this TaskType type) => type switch
    {
        TaskType.Placement => LeadStatus.Assigned,
        _ => null
    };
}


