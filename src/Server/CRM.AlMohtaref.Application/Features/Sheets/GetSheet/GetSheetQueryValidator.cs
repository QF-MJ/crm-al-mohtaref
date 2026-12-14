using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Sheets.GetSheet;

public class GetSheetQueryValidator : AbstractValidator<GetSheetQuery>
{
    public GetSheetQueryValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty()
            .WithMessage("معرف الشيت غير صالح.");
    }
}
