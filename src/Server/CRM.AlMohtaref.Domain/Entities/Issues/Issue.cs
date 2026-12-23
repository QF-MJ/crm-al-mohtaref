using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using Task = CRM.AlMohtaref.Domain.Entities.Tasks.Task;

namespace CRM.AlMohtaref.Domain.Entities.Issues;

public class Issue 
{
    public Guid Id { get; set; }

    public string Title { get; private set; } = string.Empty;

    public string? Description { get; private set; }

    public string? ResolutionNote { get; private set; }

    public IssueStatus IssueStatus { get; private set; }

    public IssueType IssueType { get; private set; }


    public Guid TaskId { get; private set; }

    public Task Task { get; private set; } = null!;


    public Guid CreatedByUserId { get; private set; }

    public User CreatedByUser { get; private set; } = null!;


    private Issue() { }

    public static Issue Create(string title, string? description, Guid taskId, Guid createdByUserId, IssueStatus issueStatus = IssueStatus.Open)
    {
        return new Issue
        {
            Id = Guid.NewGuid(),
            Title = title,
            Description = description,
            TaskId = taskId,
            CreatedByUserId = createdByUserId,
            IssueStatus = issueStatus
        };
    }

    public void UpdateDetails(string title, string? description, IssueStatus issueStatus)
    {
        Title = title;
        Description = description;
        IssueStatus = issueStatus;
    }

    public void AssignTask(Guid taskId)
    {
        TaskId = taskId;
    }
}
