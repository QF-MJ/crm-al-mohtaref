using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Campaigns;

public class UpdateCampaignCommandValidator : AbstractValidator<UpdateCampaignCommand>
{
    public UpdateCampaignCommandValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty().WithMessage("معرف الحملة مطلوب");

        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("عنوان الحملة مطلوب")
            .MaximumLength(200).WithMessage("يجب ألا يتجاوز العنوان 200 حرف");

        RuleFor(x => x.Description)
            .MaximumLength(2000).WithMessage("يجب ألا يتجاوز الوصف 2000 حرف");

        RuleFor(x => x.Status)
            .IsInEnum().WithMessage("حالة الحملة غير صالحة");

        RuleFor(x => x.TrackId)
            .NotEmpty().WithMessage("المسار مطلوب");

        RuleFor(x => x.Url)
            .NotEmpty().WithMessage("رابط الحملة مطلوب")
            .MaximumLength(500).WithMessage("يجب ألا يتجاوز الرابط 500 حرف")
            .Must(uri => Uri.TryCreate(uri, UriKind.Absolute, out var parsed)
                         && (parsed.Scheme == Uri.UriSchemeHttp || parsed.Scheme == Uri.UriSchemeHttps))
            .WithMessage("صيغة الرابط غير صحيحة");

        RuleFor(x => x.Budget)
            .GreaterThanOrEqualTo(0).WithMessage("يجب أن تكون الميزانية صفراً أو أكثر")
            .PrecisionScale(18, 2, false).WithMessage("الميزانية تتجاوز الحد المسموح");

        RuleFor(x => x.PlatformIds)
            .NotEmpty().WithMessage("يجب اختيار منصة واحدة على الأقل");

        RuleForEach(x => x.PlatformIds)
            .NotEmpty().WithMessage("معرف المنصة غير صالح");
    }
}
