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

        RuleFor(x => x.SpreadsheetId)
            .NotEmpty().WithMessage("معرف جدول البيانات مطلوب")
            .MaximumLength(150).WithMessage("يجب ألا يتجاوز معرف جدول البيانات 150 حرفاً")
            .Matches("^[a-zA-Z0-9_-]+$").WithMessage("صيغة معرف جدول البيانات غير صحيحة");


        RuleFor(x => x.Budget)
            .GreaterThanOrEqualTo(0).WithMessage("يجب أن تكون الميزانية صفراً أو أكثر")
            .PrecisionScale(18, 2, false).WithMessage("الميزانية تتجاوز الحد المسموح");

        RuleFor(x => x.PlatformIds)
            .NotEmpty().WithMessage("يجب اختيار منصة واحدة على الأقل");

        RuleForEach(x => x.PlatformIds)
            .NotEmpty().WithMessage("معرف المنصة غير صالح");
    }
}
