using CRM.AlMohtaref.Application.Features.Campaigns;
using CRM.AlMohtaref.Domain.Enums;
using FluentValidation.Results;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Campaigns.UpdateCampaign;


public class UpdateCampaignCommandValidatorTests
{
    private readonly UpdateCampaignCommandValidator _validator = new();

    private static UpdateCampaignCommand Make(
        Guid? id = null,
        string title = "حملة اختبار",
        string description = "وصف",
        CampaignStatus status = CampaignStatus.New,
        Guid? trackId = null,
        string url = "https://example.com/campaign",
        decimal budget = 100m,
        List<Guid>? platformIds = null) =>
        new(id ?? Guid.NewGuid(), title, description, status, trackId ?? Guid.NewGuid(), url, budget,
            platformIds ?? new List<Guid> { Guid.NewGuid() });

    private static bool HasErrorFor(ValidationResult result, string property) =>
        result.Errors.Any(e => e.PropertyName == property);

    private bool HasErrorFor(UpdateCampaignCommand command, string property) =>
        HasErrorFor(_validator.Validate(command), property);

    private static string UrlOfLength(int length)
    {
        const string prefix = "https://example.com/";
        return prefix + new string('a', length - prefix.Length);
    }

    public static IEnumerable<object[]> AllStatuses() =>
        Enum.GetValues<CampaignStatus>().Select(s => new object[] { s });

    [Fact]
    public void ValidCommand_IsValid() =>
        Assert.True(_validator.Validate(Make()).IsValid);

    // ---------- Id ----------

    [Fact]
    public void Id_Empty_IsInvalid() =>
        Assert.True(HasErrorFor(Make(id: Guid.Empty), "Id"));

    // ---------- Title ----------

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Title_EmptyOrWhitespace_IsInvalid(string title) =>
        Assert.True(HasErrorFor(Make(title: title), "Title"));

    [Fact]
    public void Title_Null_IsInvalid() =>
        Assert.True(HasErrorFor(Make(title: null!), "Title"));

    [Theory]
    [InlineData(200, true)]
    [InlineData(201, false)]
    public void Title_MaxLength200(int length, bool valid) =>
        Assert.Equal(valid, !HasErrorFor(Make(title: new string('a', length)), "Title"));

    // ---------- Description ----------

    [Fact]
    public void Description_Empty_IsValid() =>
        Assert.False(HasErrorFor(Make(description: ""), "Description"));

    [Theory]
    [InlineData(2000, true)]
    [InlineData(2001, false)]
    public void Description_MaxLength2000(int length, bool valid) =>
        Assert.Equal(valid, !HasErrorFor(Make(description: new string('a', length)), "Description"));


    // ---------- Status ----------

    [Theory]
    [MemberData(nameof(AllStatuses))]
    public void Status_EveryDefinedValue_IsValid(CampaignStatus status) =>
        Assert.False(HasErrorFor(Make(status: status), "Status"));

    [Fact]
    public void Status_Default_IsInvalid() =>
        Assert.True(HasErrorFor(Make(status: default), "Status"));


    [Theory]
    [InlineData(-1)]
    [InlineData(8)]
    [InlineData(999)]
    public void Status_OutOfEnumRange_IsInvalid(int raw) =>
        Assert.True(HasErrorFor(Make(status: (CampaignStatus)raw), "Status"));

    // ---------- TrackId ----------

    [Fact]
    public void TrackId_Empty_IsInvalid() =>
        Assert.True(HasErrorFor(Make(trackId: Guid.Empty), "TrackId"));

    // ---------- Url ----------

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Url_EmptyOrWhitespace_IsInvalid(string url) =>
        Assert.True(HasErrorFor(Make(url: url), "Url"));

    [Theory]
    [InlineData("not a url")]
    [InlineData("example.com")]
    [InlineData("/relative/path")]
    public void Url_NotAbsolute_IsInvalid(string url) =>
        Assert.True(HasErrorFor(Make(url: url), "Url"));

    [Theory]
    [InlineData("https://example.com")]
    [InlineData("http://example.com/a/b?x=1")]
    public void Url_HttpOrHttps_IsValid(string url) =>
        Assert.False(HasErrorFor(Make(url: url), "Url"));

    [Fact]
    public void Url_Length500_IsValid() =>
        Assert.False(HasErrorFor(Make(url: UrlOfLength(500)), "Url"));


    [Fact]
    public void Url_Length501_IsInvalid() =>
        Assert.True(HasErrorFor(Make(url: UrlOfLength(501)), "Url"));

    [Theory]
    [InlineData("javascript:alert(1)")]
    [InlineData("file:///etc/passwd")]
    [InlineData("data:text/html;base64,PHNjcmlwdD4=")]
    public void Url_NonHttpScheme_IsInvalid(string url) =>
        Assert.True(HasErrorFor(Make(url: url), "Url"));

    // ---------- Budget ----------

    [Theory]
    [InlineData(0)]
    [InlineData(0.01)]
    [InlineData(1000000)]
    public void Budget_ZeroOrMore_IsValid(double budget) =>
        Assert.False(HasErrorFor(Make(budget: (decimal)budget), "Budget"));

    [Theory]
    [InlineData(-1)]
    [InlineData(-0.01)]
    public void Budget_Negative_IsInvalid(double budget) =>
        Assert.True(HasErrorFor(Make(budget: (decimal)budget), "Budget"));

    [Fact]
    public void Budget_MaxForDecimal18_2_IsValid() =>
        Assert.False(HasErrorFor(Make(budget: 9_999_999_999_999_999.99m), "Budget"));

    [Fact]
    public void Budget_ExceedsDecimal18_2_IsInvalid() =>
        Assert.True(HasErrorFor(Make(budget: 10_000_000_000_000_000m), "Budget"));

    // ---------- PlatformIds ----------

    [Fact]
    public void PlatformIds_Empty_IsInvalid() =>
        Assert.True(HasErrorFor(Make(platformIds: new List<Guid>()), "PlatformIds"));

    [Fact]
    public void PlatformIds_Null_IsInvalid()
    {
        var command = new UpdateCampaignCommand(
            Guid.NewGuid(), "t", "d", CampaignStatus.New, Guid.NewGuid(), "https://example.com", 1m, null!);

        Assert.True(HasErrorFor(command, "PlatformIds"));
    }

    [Fact]
    public void PlatformIds_MultipleValid_IsValid() =>
        Assert.True(_validator.Validate(
            Make(platformIds: new List<Guid> { Guid.NewGuid(), Guid.NewGuid() })).IsValid);

    [Fact]
    public void PlatformIds_ContainingEmptyGuid_IsInvalid() =>
        Assert.True(HasErrorFor(
            Make(platformIds: new List<Guid> { Guid.NewGuid(), Guid.Empty }), "PlatformIds[1]"));

    // ---------- Everything invalid ----------

    [Fact]
    public void AllInvalid_ReportsEveryProperty()
    {
        var command = new UpdateCampaignCommand(
            Guid.Empty, "", new string('a', 2001), default, Guid.Empty, "bad", -1m, new List<Guid>());

        var result = _validator.Validate(command);

        Assert.True(HasErrorFor(result, "Id"));
        Assert.True(HasErrorFor(result, "Title"));
        Assert.True(HasErrorFor(result, "Description"));
        Assert.True(HasErrorFor(result, "Status"));
        Assert.True(HasErrorFor(result, "TrackId"));
        Assert.True(HasErrorFor(result, "Url"));
        Assert.True(HasErrorFor(result, "Budget"));
        Assert.True(HasErrorFor(result, "PlatformIds"));
    }
}
