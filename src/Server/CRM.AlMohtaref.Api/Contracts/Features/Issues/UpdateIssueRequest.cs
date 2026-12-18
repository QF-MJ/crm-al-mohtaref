using CRM.AlMohtaref.Application.Features.Issues.UpdateIssue;

namespace CRM.AlMohtaref.Api.Contracts.Features.Issues;

public sealed record UpdateIssueRequest(string Title, string? Description)
{
    public UpdateIssueCommand ToCommand(Guid id) => new(
        Id: id,
        Title: Title,
        Description: Description
    );
}
