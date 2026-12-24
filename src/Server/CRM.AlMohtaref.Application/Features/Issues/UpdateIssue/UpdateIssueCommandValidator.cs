using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Issues.UpdateIssue;

public sealed class UpdateIssueCommandValidator : AbstractValidator<UpdateIssueCommand>
{
    public UpdateIssueCommandValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty()
            .WithMessage("معرف المشكلة مطلوب");

        RuleFor(x => x.Title)
            .NotEmpty()
            .WithMessage("عنوان المشكلة مطلوب")
            .MaximumLength(200)
            .WithMessage("عنوان المشكلة يجب ألا يتجاوز 200 حرف");

        RuleFor(x => x.Description)
            .MaximumLength(2000)
            .When(x => !string.IsNullOrEmpty(x.Description))
            .WithMessage("وصف المشكلة يجب ألا يتجاوز 2000 حرف");
    }
}
