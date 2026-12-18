using CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Rules;
using IssueState = CRM.AlMohtaref.Domain.Enums.IssueStatus;
using TaskState = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Issues;

// Issue: one Issue per Task of type Issue (CK_Issues_TaskType_IssueOnly + FK (TaskId, TaskType) -> Tasks (Id, TaskType)).
// The shadow property TaskType must be Issue, and the Issue is created by the same employee who created the task.
// Title / description are the task's, the status follows the task's status.
internal static class IssueSeedRules
{
    public static Guid IdOf(int index) => TaskSeedRules.StableGuid("Issue", index);

    public static IssueState StateOf(TaskState status, int index)
    {
        return status switch
        {
            TaskState.Pending => IssueState.Open,
            TaskState.InProgress => IssueState.InProgress,
            TaskState.Completed => index % 2 == 0 ? IssueState.Resolved : IssueState.Closed,
            TaskState.Cancelled => IssueState.Closed,
            TaskState.OnHold => IssueState.Open,
            _ => IssueState.Open
        };
    }
}
