using TaskType = CRM.AlMohtaref.Domain.Enums.TaskType;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Rules;

// StudentTask: one row for every (sub-task, student) pair of the task plan (see TaskPlanner / TaskSeedRules).
// The shadow property TaskType of StudentTask is always SubTask.
internal static class StudentTaskSeedRules
{
    public const TaskType LinkedTaskType = TaskType.SubTask;

    public static Guid IdOf(int index) => TaskSeedRules.StableGuid("StudentTask", index);
}
