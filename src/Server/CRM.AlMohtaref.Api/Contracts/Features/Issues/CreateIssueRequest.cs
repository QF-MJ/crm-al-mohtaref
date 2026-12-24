using CRM.AlMohtaref.Application.Features.Issues.CreateIssue;
using CRM.AlMohtaref.Application.Features.Tasks.CreateTask;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Api.Contracts.Issues;

public sealed record CreateIssueRequest(string Title, string? Description, IssueType IssueType, DateTime StartTime, DateTime EndTime,
    Guid AssignedToUserId, List<CreateSubTaskItemCommand>? SubTasks = null)
{
    public CreateIssueCommand ToCommand() => new(
        Title,
        Description,
        IssueType,
        StartTime,
        EndTime,
        AssignedToUserId,
        SubTasks
    );
}
