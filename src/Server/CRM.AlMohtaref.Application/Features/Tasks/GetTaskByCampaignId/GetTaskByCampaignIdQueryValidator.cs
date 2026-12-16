using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Tasks.GetTaskByCampaignId;

public sealed class GetTaskByCampaignIdQueryValidator : AbstractValidator<GetTaskByCampaignIdQuery>
{
    public GetTaskByCampaignIdQueryValidator()
    {
        RuleFor(x => x.CampaignId)
            .NotEmpty()
            .WithMessage("معرف الحملة غير صالح.");
    }
}
