using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Tags.AddTag;

public class AddTagCommandValidator : AbstractValidator<AddTagCommand>
{
    public AddTagCommandValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("اسم الوسم مطلوب")
            .MaximumLength(100).WithMessage("يجب ألا يتجاوز اسم الوسم 100 حرف");
    }
}
