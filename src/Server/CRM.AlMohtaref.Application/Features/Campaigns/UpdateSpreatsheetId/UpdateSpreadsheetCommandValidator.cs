using CRM.AlMohtaref.Application.Features.Campaigns.UpdateSpreatsheet;
using FluentValidation;
using System.Text.RegularExpressions;

namespace CRM.AlMohtaref.Application.Features.Campaigns.UpdateSpreadsheet;

public sealed class UpdateSpreadsheetCommandValidator : AbstractValidator<UpdateSpreadsheetCommand>
{
    private static readonly Regex SpreadsheetPathRegex = new(
        @"^/spreadsheets/(u/\d+/)?d/[a-zA-Z0-9_-]{20,150}(/|$)",
        RegexOptions.Compiled);

    public UpdateSpreadsheetCommandValidator()
    {
        RuleFor(x => x.CampaignId)
            .NotEmpty()
            .WithMessage("معرّف الحملة مطلوب");

        RuleFor(x => x.Url)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("رابط غوغل شيت مطلوب")
            .MaximumLength(2048)
            .WithMessage("رابط غوغل شيت يجب ألا يتجاوز 2048 حرفاً")
            .Must(BeAGoogleDocsUrl)
            .WithMessage("رابط غوغل شيت يجب أن يكون رابط https://docs.google.com صالح")
            .Must(ContainValidSpreadsheetId)
            .WithMessage("رابط غوغل شيت يجب أن يحتوي على معرّف شيت (Spreadsheet ID) صالح");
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