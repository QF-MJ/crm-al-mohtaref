using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Issues.GetIssue;

public sealed class GetIssueQueryValidator : AbstractValidator<GetIssueQuery>
{
    public GetIssueQueryValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty()
            .WithMessage("معرّف المشكلة مطلوب");
    }
}
