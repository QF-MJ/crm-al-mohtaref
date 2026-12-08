using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Campaigns.AddSpreatSheet;

public sealed class AddSpreatSheetCommandValidator : AbstractValidator<AddSpreatSheetCommand>
{
    public AddSpreatSheetCommandValidator()
    {
        RuleFor(x => x.campaignId)
            .NotEmpty()
            .WithMessage("Campaign Id is required.");

        RuleFor(x => x.url)
            .NotEmpty()
            .WithMessage("Spreadsheet URL is required.")
            .MaximumLength(2048)
            .WithMessage("Spreadsheet URL must not exceed 2048 characters.")
            .Must(BeAValidUrl)
            .WithMessage("Spreadsheet URL must be a valid http/https URL.");
    }

    private static bool BeAValidUrl(string url)
    {
        return Uri.TryCreate(url, UriKind.Absolute, out var uri)
               && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
    }
}