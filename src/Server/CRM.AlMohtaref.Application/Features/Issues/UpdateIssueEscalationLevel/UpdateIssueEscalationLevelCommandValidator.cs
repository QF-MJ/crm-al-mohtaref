using FluentValidation;

public class UpdateIssueEscalationLevelCommandValidator
    : AbstractValidator<UpdateIssueEscalationLevelCommand>
{
    public UpdateIssueEscalationLevelCommandValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty();

        RuleFor(x => x.EscalationLevel)
            .IsInEnum();
    }
}