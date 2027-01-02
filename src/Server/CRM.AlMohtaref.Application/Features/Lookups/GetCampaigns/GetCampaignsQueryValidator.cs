using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Lookups.Queries.GetCampaigns;

public sealed class GetCampaignsQueryValidator : AbstractValidator<GetCampaignsQuery>
{
    public GetCampaignsQueryValidator()
    {
        RuleFor(x => x.PageNumber)
            .GreaterThanOrEqualTo(1)
            .WithMessage("رقم الصفحة يجب أن يكون 1 أو أكثر");

        RuleFor(x => x.Title)
            .MaximumLength(100)
            .WithMessage("نص البحث يجب ألا يتجاوز 100 حرف")
            .When(x => !string.IsNullOrWhiteSpace(x.Title));

        RuleFor(x => x.Status)
            .IsInEnum()
            .WithMessage("حالة الحملة غير صالحة")
            .When(x => x.Status.HasValue);
    }
}
