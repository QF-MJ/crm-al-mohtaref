using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Issues.UpdateIssueStatus;

public sealed class UpdateIssueStatusCommandValidator : AbstractValidator<UpdateIssueStatusCommand>
{
    public UpdateIssueStatusCommandValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty()
            .WithMessage("معرّف المشكلة مطلوب");

        RuleFor(x => x.Status)
            .IsInEnum()
            .WithMessage("حالة المشكلة غير صالحة");
    }
}
