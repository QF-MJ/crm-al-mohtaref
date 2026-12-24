using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Notes.UpdateNote;

public class UpdateNoteCommandValidator : AbstractValidator<UpdateNoteCommand>
{
    public UpdateNoteCommandValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty().WithMessage("معرف الملاحظة مطلوب.");

        RuleFor(x => x.Text)
            .NotEmpty().WithMessage("نص الملاحظة لا يمكن أن يكون فارغاً.")
            .MaximumLength(2000).WithMessage("نص الملاحظة يجب ألا يتجاوز 2000 حرف.");

        RuleFor(x => x.Source)
            .IsInEnum().WithMessage("مصدر الملاحظة غير صالح.");
    }
}
