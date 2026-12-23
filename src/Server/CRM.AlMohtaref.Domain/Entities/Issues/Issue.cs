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

    public IssueEscalationLevel EscalationLevel { get; private set; } = IssueEscalationLevel.None;

    public Guid? TaskId { get; private set; }

    public Task? Task { get; private set; } = null!;


    public Guid CreatedByUserId { get; private set; }

    public User CreatedByUser { get; private set; } = null!;


    private Issue() { }

    public static Issue Create(string title, string? description, IssueType issueType, Guid createdByUserId, IssueStatus issueStatus = IssueStatus.Open)
    {
        return new Issue
        {
            Id = Guid.NewGuid(),
            Title = title,
            Description = description,
            IssueType = issueType,
            CreatedByUserId = createdByUserId,
            IssueStatus = issueStatus
        };
    }

    public Issue(string title, string? description, IssueType issueType, Guid taskId, Guid createdByUserId, IssueStatus issueStatus = IssueStatus.Open, Guid? id = null)
    {
        Id = id ?? Guid.NewGuid();
        Title = title;
        Description = description;
        IssueType = issueType;
        TaskId = taskId;
        CreatedByUserId = createdByUserId;
        IssueStatus = issueStatus;
    }

    public void Update(string title, string? description, IssueType issueType)
    {
        Title = title;
        Description = description;
        IssueType = issueType;
    }


    public void Update(string title, string? description)
    {
        Title = title;
        Description = description;
    }

    public void AssignTask(Guid taskId)
    {
        TaskId = taskId;
    }

    public void ChangeStatus(IssueStatus status)
    {
        IssueStatus = status;
    }

    public void Escalate(IssueEscalationLevel level)
    {
        EscalationLevel = level;
    }

    public void UpdateResolutionNote(string? resolutionNote)
    {
        ResolutionNote = string.IsNullOrWhiteSpace(resolutionNote)
            ? null
            : resolutionNote.Trim();
    }

}
