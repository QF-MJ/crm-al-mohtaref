using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetUsers;

public sealed class GetCoursesQueryValidator : AbstractValidator<GetCoursesQuery>
{
    public GetCoursesQueryValidator()
    {
        RuleFor(x => x.CampaignId)
            .NotEmpty()
            .WithMessage("معرّف الحملة مطلوب.");
    }
}
