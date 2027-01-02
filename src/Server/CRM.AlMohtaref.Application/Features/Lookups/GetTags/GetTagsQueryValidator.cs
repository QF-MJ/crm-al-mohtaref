using CRM.AlMohtaref.Application.Features.Lookups.GetTags;
using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Lookups.Queries.GetTags;

public sealed class GetTagsQueryValidator : AbstractValidator<GetTagsQuery>
{
    public GetTagsQueryValidator()
    {
        RuleFor(x => x.PageNumber)
            .GreaterThanOrEqualTo(1)
            .WithMessage("رقم الصفحة يجب أن يكون 1 أو أكثر.");

        RuleFor(x => x.Name)
            .MaximumLength(100)
            .WithMessage("نص البحث يجب ألا يتجاوز 100 حرف.")
            .When(x => !string.IsNullOrWhiteSpace(x.Name));
    }
}
