using CRM.AlMohtaref.Application.Features.Campaigns.UpdateSpreadsheet;
using CRM.AlMohtaref.Application.Features.Campaigns.UpdateSpreatsheet;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Campaigns;

public class UpdateSpreadsheetCommandValidatorTests
{
    private const string UrlPrefix = "https://docs.google.com/spreadsheets/d/";
    private const string ValidId = "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms";
    private const int MaxUrlLength = 2048;
    private const int DbMaxSpreadsheetIdLength = 150;
    private const int MinSpreadsheetIdLength = 20;

    private readonly UpdateSpreadsheetCommandValidator _validator = new();

    private static UpdateSpreadsheetCommand CommandWith(string? url) => new(Guid.NewGuid(), url!);

    private bool UrlHasError(string? url) =>
        _validator.Validate(CommandWith(url)).Errors.Any(e => e.PropertyName == "Url");

    [Theory]
    [InlineData("https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms")]
    [InlineData("https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/")]
    [InlineData("https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit#gid=0")]
    [InlineData("https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit?usp=sharing")]
    [InlineData("https://docs.google.com/spreadsheets/u/0/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit")]
    [InlineData("https://DOCS.GOOGLE.COM/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit")]
    public void ValidGoogleSheetUrls_Pass(string url) =>
        Assert.True(_validator.Validate(CommandWith(url)).IsValid);

    [Fact]
    public void EmptyCampaignId_IsInvalid()
    {
        var result = _validator.Validate(new UpdateSpreadsheetCommand(Guid.Empty, UrlPrefix + ValidId));

        Assert.Contains(result.Errors, e => e.PropertyName == "CampaignId");
        Assert.DoesNotContain(result.Errors, e => e.PropertyName == "Url");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void EmptyUrl_IsInvalid_WithSingleError(string? url)
    {
        var result = _validator.Validate(CommandWith(url));

        Assert.Single(result.Errors, e => e.PropertyName == "Url");
    }

    [Fact]
    public void UrlAtMaxLength_IsValid()
    {
        var prefix = UrlPrefix + ValidId + "/edit?x=";
        var url = prefix + new string('a', MaxUrlLength - prefix.Length);

        Assert.Equal(MaxUrlLength, url.Length);
        Assert.False(UrlHasError(url));
    }

    [Fact]
    public void UrlExceedingMaxLength_IsInvalid()
    {
        var prefix = UrlPrefix + ValidId + "/edit?x=";
        var url = prefix + new string('a', MaxUrlLength - prefix.Length + 1);

        Assert.Equal(MaxUrlLength + 1, url.Length);
        Assert.True(UrlHasError(url));
    }

    [Theory]
    [InlineData("")]
    [InlineData("/")]
    [InlineData("/edit")]
    public void SpreadsheetIdAtDbMaxLength_IsValid(string suffix) =>
        Assert.False(UrlHasError(UrlPrefix + new string('a', DbMaxSpreadsheetIdLength) + suffix));

    [Theory]
    [InlineData("")]
    [InlineData("/")]
    [InlineData("/edit")]
    public void SpreadsheetIdExceedingDbMaxLength_IsInvalid(string suffix) =>
        Assert.True(UrlHasError(UrlPrefix + new string('a', DbMaxSpreadsheetIdLength + 1) + suffix));

    [Theory]
    [InlineData("")]
    [InlineData("/edit")]
    public void SpreadsheetIdAtMinLength_IsValid(string suffix) =>
        Assert.False(UrlHasError(UrlPrefix + new string('a', MinSpreadsheetIdLength) + suffix));

    [Theory]
    [InlineData("")]
    [InlineData("/edit")]
    public void SpreadsheetIdBelowMinLength_IsInvalid(string suffix) =>
        Assert.True(UrlHasError(UrlPrefix + new string('a', MinSpreadsheetIdLength - 1) + suffix));

    [Theory]
    [InlineData("http://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit")]
    [InlineData("ftp://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit")]
    [InlineData("https://evil.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit")]
    [InlineData("https://docs.google.com.evil.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit")]
    [InlineData("https://drive.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit")]
    [InlineData("not a url")]
    [InlineData("docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms")]
    public void NonGoogleDocsHttpsUrls_AreInvalid(string url) =>
        Assert.True(UrlHasError(url));

    [Theory]
    [InlineData("https://docs.google.com/")]
    [InlineData("https://docs.google.com/spreadsheets/d/")]
    [InlineData("https://docs.google.com/spreadsheets/d/short")]
    [InlineData("https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvB")]
    [InlineData("https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBd.ZjgmUUqptlbs74OgvE2upms/edit")]
    [InlineData("https://docs.google.com/document/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit")]
    [InlineData("https://docs.google.com/presentation/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit")]
    [InlineData("https://docs.google.com/spreadsheets/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms")]
    public void GoogleDocsUrlsWithoutValidSpreadsheetId_AreInvalid(string url) =>
        Assert.True(UrlHasError(url));
}