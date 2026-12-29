using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Campaigns.UpdateContactStatus;

public class UpdateContactStatusCommandValidator : AbstractValidator<UpdateContactStatusCommand>
{
    public UpdateContactStatusCommandValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty()
            .WithMessage("معرّف العميل مطلوب");

        RuleFor(x => x.Status)
            .IsInEnum()
            .WithMessage("حالة التواصل غير صالحة");
    }
}
