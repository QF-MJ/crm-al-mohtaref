using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Courses.UpdateCourse;

public class UpdateCourseCommandValidator : AbstractValidator<UpdateCourseCommand>
{
    public UpdateCourseCommandValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty()
            .WithMessage("معرف الكورس مطلوب");

        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("اسم الكورس مطلوب")
            .MaximumLength(200).WithMessage("اسم الكورس يجب ألا يتجاوز 200 حرف");

        RuleFor(x => x.StartTime)
            .NotEmpty()
            .WithMessage("تاريخ بدء الكورس مطلوب");

        RuleFor(x => x.EndTime)
            .NotEmpty().WithMessage("تاريخ انتهاء الكورس مطلوب")
            .Must((x, endTime) => endTime >= x.StartTime)
            .WithMessage("تاريخ انتهاء الكورس يجب أن يكون بعد تاريخ البدء");

        RuleFor(x => x.Fees)
            .GreaterThanOrEqualTo(0)
            .WithMessage("رسوم الكورس يجب ألا تكون قيمة سالبة");

        RuleFor(x => x.TrackId)
            .NotEmpty()
            .WithMessage("يجب تحديد التراك");

        RuleFor(x => x.CampaignId)
            .NotEmpty()
            .WithMessage("يجب تحديد الحملة");

        RuleFor(x => x.MaxCapacity)
            .GreaterThan(0)
            .WithMessage("الحد الأقصى لعدد الطلاب يجب أن يكون أكبر من صفر");

        RuleFor(x => x.Days)
            .GreaterThan(0)
            .WithMessage("يجب تحديد يوم واحد على الأقل للكورس");

        RuleFor(x => x.WhatsappGroupLink)
            .NotEmpty()
            .WithMessage("رابط مجموعة واتساب مطلوب")
            .Must(BeValidWhatsappLink)
            .WithMessage("رابط مجموعة واتساب غير صالح");
    }

    private static bool BeValidWhatsappLink(string link)
    {
        if (string.IsNullOrWhiteSpace(link))
            return false;

        return Uri.TryCreate(link, UriKind.Absolute, out var uri)
               && uri.Scheme == Uri.UriSchemeHttps
               && (uri.Host.Equals("chat.whatsapp.com", StringComparison.OrdinalIgnoreCase)
                   || uri.Host.Equals("wa.me", StringComparison.OrdinalIgnoreCase));
    }
}