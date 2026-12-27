using CRM.AlMohtaref.Domain.Enums;

public record UpdateIssueEscalationLevelRequest(IssueEscalationLevel EscalationLevel)
{
    public UpdateIssueEscalationLevelCommand ToCommand(Guid id)
        => new(id, EscalationLevel);
}