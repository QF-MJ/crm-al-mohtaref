using CRM.AlMohtaref.Application.Features.Issues.UpdateIssueStatus;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Api.Contracts.Issues; 

public sealed record UpdateIssueStatusRequest(IssueStatus Status)
{
    public UpdateIssueStatusCommand ToCommand(Guid id) => new(id, Status);
}
