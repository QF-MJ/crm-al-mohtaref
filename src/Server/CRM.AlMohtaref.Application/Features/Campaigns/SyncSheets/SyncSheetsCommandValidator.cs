using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Campaigns.SyncSheets;

public class SyncSheetsCommandValidator : AbstractValidator<SyncSheetsCommand>
{
    public SyncSheetsCommandValidator()
    {
        RuleFor(x => x.CampaignId)
            .NotEmpty()
            .WithMessage("معرف الحملة مطلوب");
    }
}
