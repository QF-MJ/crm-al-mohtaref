using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Questions.UpdateQuestion;

public class QuestionOptionCommandValidator : AbstractValidator<QuestionOptionCommand>
{
    public QuestionOptionCommandValidator()
    {
        RuleFor(x => x.OptionText)
            .NotEmpty().WithMessage("نص الخيار مطلوب")
            .MaximumLength(300).WithMessage("نص الخيار يجب ألا يتجاوز 300 حرف");

        RuleFor(x => x.TagIds)
            .Cascade(CascadeMode.Stop)
            .NotEmpty().WithMessage("يجب تحديد وسم (Tag) واحد على الأقل لكل خيار")
            .Must(tags => tags!.Distinct().Count() == tags!.Count).WithMessage("لا يمكن تكرار نفس الوسم للخيار الواحد");

        RuleForEach(x => x.TagIds)
            .NotEmpty().WithMessage("معرف الوسم غير صالح");
    }
}
