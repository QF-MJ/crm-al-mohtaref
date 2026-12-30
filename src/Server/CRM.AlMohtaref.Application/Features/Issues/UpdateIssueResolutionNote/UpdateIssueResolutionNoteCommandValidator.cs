using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Issues.UpdateIssueResolutionNote;

public sealed class UpdateIssueResolutionNoteCommandValidator : AbstractValidator<UpdateIssueResolutionNoteCommand>
{
    public UpdateIssueResolutionNoteCommandValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty()
            .WithMessage("معرف المشكلة مطلوب");

        RuleFor(x => x.ResolutionNote)
            .MaximumLength(2000)
            .WithMessage("ملاحظة الحل يجب ألا تتجاوز 2000 حرف")
            .When(x => x.ResolutionNote is not null);
    }
}
