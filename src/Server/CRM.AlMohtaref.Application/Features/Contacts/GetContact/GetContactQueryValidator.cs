using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Contacts.GetContact;

public sealed class GetContactQueryValidator : AbstractValidator<GetContactQuery>
{
    public GetContactQueryValidator()
    {
        RuleFor(x => x.StudentId)
            .NotEmpty()
            .WithMessage("معرف الطالب مطلوب");

        RuleFor(x => x.Sections)
            .Cascade(CascadeMode.Stop)
            .NotNull()
            .WithMessage("يجب تحديد قسم واحد على الأقل")
            .NotEmpty()
            .WithMessage("يجب تحديد قسم واحد على الأقل")
            .Must(sections => sections.Distinct().Count() == sections.Count)
            .WithMessage("لا يمكن تكرار نفس القسم في الطلب");

        RuleForEach(x => x.Sections)
            .IsInEnum()
            .WithMessage("القسم المحدد غير صالح");
    }
}
