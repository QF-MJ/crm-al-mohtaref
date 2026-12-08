using System.Text.RegularExpressions;
using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Campaigns.UpdateSpreatsheet;

public sealed class UpdateSpreatsheetCommandValidator : AbstractValidator<UpdateSpreatsheetCommand>
{
    private static readonly Regex SpreadsheetPathRegex = new(
        @"^/spreadsheets/(u/\d+/)?d/[a-zA-Z0-9_-]{20,}(/|$)",
        RegexOptions.Compiled);

    public UpdateSpreatsheetCommandValidator()
    {
        RuleFor(x => x.CampaignId)
            .NotEmpty()
            .WithMessage("Campaign Id is required.");

        RuleFor(x => x.Url)
            .Cascade(CascadeMode.Stop) 
            .NotEmpty()
            .WithMessage("Spreadsheet URL is required.")
            .MaximumLength(2048)
            .WithMessage("Spreadsheet URL must not exceed 2048 characters.")
            .Must(BeAGoogleDocsUrl)
            .WithMessage("Spreadsheet URL must be a valid https://docs.google.com URL.")
            .Must(ContainValidSpreadsheetId)
            .WithMessage("Spreadsheet URL must contain a valid Spreadsheet ID.");
    }

    private static bool BeAGoogleDocsUrl(string url)
    {
        return Uri.TryCreate(url, UriKind.Absolute, out var uri)
               && uri.Scheme == Uri.UriSchemeHttps
               && uri.Host.Equals("docs.google.com", StringComparison.OrdinalIgnoreCase);
    }

    private static bool ContainValidSpreadsheetId(string url)
    {
        return Uri.TryCreate(url, UriKind.Absolute, out var uri)
               && SpreadsheetPathRegex.IsMatch(uri.AbsolutePath);
    }
}