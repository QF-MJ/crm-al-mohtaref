using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Contacts.UpdateContact;

public sealed class UpdateContactCommandValidator : AbstractValidator<UpdateContactCommand>
{
    public UpdateContactCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();

        RuleFor(x => x.FullName)
            .NotEmpty()
            .MaximumLength(200);

        RuleFor(x => x.PhoneNumber)
            .NotEmpty()
            .MaximumLength(20)
            .Matches(@"^\+?[0-9]{7,15}$")
            .WithMessage("رقم الهاتف غير صالح");

        When(x => x.TagIds is not null, () =>
        {
            RuleForEach(x => x.TagIds!).NotEmpty();

            RuleFor(x => x.TagIds!)
                .Must(ids => ids.Count <= 50)
                .WithMessage("لا يمكن إضافة أكثر من 50 تاغ");

            RuleFor(x => x.TagIds!)
                .Must(ids => ids.Distinct().Count() == ids.Count)
                .WithMessage("التاغز مكررة");
        });
    }
}