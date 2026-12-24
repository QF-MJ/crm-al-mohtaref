using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Students.UpdateStudent;

public sealed class UpdateStudentCommandValidator : AbstractValidator<UpdateStudentCommand>
{
    public UpdateStudentCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();

        RuleFor(x => x.FullName)
            .NotEmpty()
            .MaximumLength(200);

        When(x => x.TagIds is not null, () =>
        {
            RuleForEach(x => x.TagIds!).NotEmpty();

            RuleFor(x => x.TagIds!)
                .Must(ids => ids.Count <= 50)
                .WithMessage("لا يمكن إضافة أكثر من 50 تاغ");

            RuleFor(x => x.TagIds!)
                .Must(ids => ids.Distinct().Count() == ids.Count)
                .WithMessage("التاغات مكررة");
        });
    }
}
