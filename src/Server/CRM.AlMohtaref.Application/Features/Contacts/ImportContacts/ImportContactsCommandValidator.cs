using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;

public class ImportContactsCommandValidator : AbstractValidator<ImportContactsCommand>
{
    public ImportContactsCommandValidator()
    {
        RuleFor(x => x.CampaignId)
            .NotEmpty()
            .When(x => x.CampaignId.HasValue)
            .WithMessage("معرف الحملة غير صالح");
    }
}