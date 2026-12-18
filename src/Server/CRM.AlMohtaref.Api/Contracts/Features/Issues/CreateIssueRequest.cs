using CRM.AlMohtaref.Application.Features.Issues.CreateIssue;

namespace CRM.AlMohtaref.Api.Contracts.Issues;

public sealed record CreateIssueRequest(string Title, string? Description)
{
    public CreateIssueCommand ToCommand() => new(Title, Description);
}