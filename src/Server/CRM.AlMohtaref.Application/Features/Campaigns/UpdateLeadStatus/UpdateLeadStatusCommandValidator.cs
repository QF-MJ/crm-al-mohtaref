using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Campaigns.UpdateLeadStatus;

public class UpdateLeadStatusCommandValidator : AbstractValidator<UpdateLeadStatusCommand>
{
    public UpdateLeadStatusCommandValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty().WithMessage("معرف العميل المحتمل مطلوب");

        RuleFor(x => x.Status)
            .IsInEnum().WithMessage("حالة العميل المحتمل غير صالحة");
    }
}
