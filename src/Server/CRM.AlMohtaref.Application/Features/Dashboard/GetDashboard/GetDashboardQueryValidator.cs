using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Dashboard.GetDashboard;

public sealed class GetDashboardQueryValidator : AbstractValidator<GetDashboardQuery>
{
    public GetDashboardQueryValidator()
    {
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

        RuleFor(x => x.UtcOffsetMinutes)
            .InclusiveBetween(-720, 840)
            .WithMessage("فرق التوقيت غير صالح");

        RuleFor(x => x.UserId)
            .NotEmpty()
            .WithMessage("معرف المستخدم مطلوب");
    }
    }
}