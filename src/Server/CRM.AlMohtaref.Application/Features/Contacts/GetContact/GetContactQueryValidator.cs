
using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Contacts.GetContact;

public sealed class GetContactQueryValidator : AbstractValidator<GetContactQuery>
{
    private static readonly HashSet<UnifiedProfileSection> StudentSections =
    [
        UnifiedProfileSection.StudentTags,
        UnifiedProfileSection.StudentCampaignLeads,
        UnifiedProfileSection.StudentEnrollments,
        UnifiedProfileSection.StudentPayments
    ];

    public GetContactQueryValidator()
    {
        RuleFor(x => x)
            .Must(x => x.ContactId.HasValue ^ x.StudentId.HasValue)
            .WithMessage("يجب تحديد معرف جهة الاتصال أو معرف الطالب، وليس كليهما");

        RuleFor(x => x.ContactId)
            .NotEmpty()
            .When(x => x.ContactId.HasValue)
            .WithMessage("معرف جهة الاتصال غير صالح");

        RuleFor(x => x.StudentId)
            .NotEmpty()
            .When(x => x.StudentId.HasValue)
            .WithMessage("معرف الطالب غير صالح");

        RuleFor(x => x.Sections)
            .Cascade(CascadeMode.Stop)
            .NotNull()
            .NotEmpty()
            .WithMessage("يجب تحديد قسم واحد على الأقل")
            .Must(sections => sections.Distinct().Count() == sections.Count)
            .WithMessage("لا يمكن تكرار نفس القسم في الطلب");

        RuleForEach(x => x.Sections)
            .IsInEnum()
            .WithMessage("القسم المحدد غير صالح");

        RuleFor(x => x)
            .Must(x => x.Sections == null ||
                       !x.Sections.Any(StudentSections.Contains) ||
                       x.StudentId.HasValue)
            .WithMessage("لا يمكن طلب أقسام الطالب دون تحديد معرف الطالب");
    }
}
