using CRM.AlMohtaref.Application.Features.Issues.UpdateIssueResolutionNote;

namespace CRM.AlMohtaref.Api.Contracts.Issues;

public sealed record UpdateIssueResolutionNoteRequest(string? ResolutionNote)
{
    public UpdateIssueResolutionNoteCommand ToCommand(Guid id) => new(id, ResolutionNote);
}