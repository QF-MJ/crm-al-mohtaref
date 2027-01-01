using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Tags.AddTag;

public class CreateTagCommandValidator : AbstractValidator<CreateTagCommand>
{
    public CreateTagCommandValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("اسم الوسم مطلوب")
            .MaximumLength(100).WithMessage("يجب ألا يتجاوز اسم الوسم 100 حرف");
    }
}
