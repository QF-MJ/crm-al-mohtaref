using CRM.AlMohtaref.Application.Features.Issues.GetIssues;
using CRM.AlMohtaref.Domain.Enums;
using FluentValidation.TestHelper;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues.GetIssues;

// Validator = configuration rules only (shape of the input and relations between its fields).
public class GetIssuesQueryValidatorTests
{
    private readonly GetIssuesQueryValidator _validator = new();

    private static readonly DateTime Start = new(2026, 11, 24);

    // ---------- Builders ----------

    private static GetIssuesQuery Valid(int page = 1) => new(
        AssignedToUserId: Guid.NewGuid(),
        CreatedByUserId: Guid.NewGuid(),
        PageNumber: page,
        Title: "مشكلة",
        IssueStatus: IssueStatus.Open,
        StartTime: Start,
        EndTime: Start.AddDays(7));

    public static IEnumerable<object[]> AllStatuses() =>
        Enum.GetValues<IssueStatus>().Select(s => new object[] { s });

    // ---------- Happy path ----------

    [Fact]
    public void ValidQuery_HasNoErrors()
    {
        _validator.TestValidate(Valid()).ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void QueryWithoutAnyFilter_HasNoErrors()
    {
        _validator.TestValidate(new GetIssuesQuery()).ShouldNotHaveAnyValidationErrors();
    }

    // ---------- PageNumber ----------

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(int.MinValue)]
    public void PageNumber_NotPositive_Fails(int page)
    {
        _validator.TestValidate(Valid(page)).ShouldHaveValidationErrorFor(x => x.PageNumber);
    }

    [Theory]
    [InlineData(1)]
    [InlineData(2)]
    [InlineData(10_000)]
    public void PageNumber_Positive_Passes(int page)
    {
        _validator.TestValidate(Valid(page)).ShouldNotHaveValidationErrorFor(x => x.PageNumber);
    }

    // ---------- Title ----------

    [Fact]
    public void Title_Null_Passes()
    {
        _validator.TestValidate(Valid() with { Title = null }).ShouldNotHaveValidationErrorFor(x => x.Title);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Title_EmptyOrWhitespace_Fails(string title)
    {
        _validator.TestValidate(Valid() with { Title = title })
            .ShouldHaveValidationErrorFor(x => x.Title)
            .WithErrorMessage("عنوان المشكلة لا يمكن أن يكون فارغاً");
    }

    // ---------- IssueStatus ----------

    [Fact]
    public void IssueStatus_Null_Passes()
    {
        _validator.TestValidate(Valid() with { IssueStatus = null })
            .ShouldNotHaveValidationErrorFor(x => x.IssueStatus);
    }

    [Theory]
    [MemberData(nameof(AllStatuses))]
    public void IssueStatus_Defined_Passes(IssueStatus status)
    {
        _validator.TestValidate(Valid() with { IssueStatus = status })
            .ShouldNotHaveValidationErrorFor(x => x.IssueStatus);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(99)]
    [InlineData(9999)]
    public void IssueStatus_Undefined_Fails(int raw)
    {
        _validator.TestValidate(Valid() with { IssueStatus = (IssueStatus)raw })
            .ShouldHaveValidationErrorFor(x => x.IssueStatus)
            .WithErrorMessage("حالة المشكلة غير صالحة");
    }

    // ---------- Dates ----------

    [Fact]
    public void EndTime_BeforeStartTime_Fails()
    {
        _validator.TestValidate(Valid() with { StartTime = Start, EndTime = Start.AddDays(-1) })
            .ShouldHaveValidationErrorFor(x => x.EndTime)
            .WithErrorMessage("تاريخ النهاية يجب أن يكون أكبر من أو يساوي تاريخ البداية");
    }

    [Fact]
    public void EndTime_SameDayAsStartTime_Passes()
    {
        _validator.TestValidate(Valid() with { StartTime = Start, EndTime = Start })
            .ShouldNotHaveValidationErrorFor(x => x.EndTime);
    }

    // Only the date part matters (the DB columns are of type date): an earlier time on the same day is fine.
    [Fact]
    public void EndTime_SameDayButEarlierTime_Passes()
    {
        _validator.TestValidate(Valid() with { StartTime = Start.AddHours(23), EndTime = Start.AddHours(1) })
            .ShouldNotHaveValidationErrorFor(x => x.EndTime);
    }

    [Fact]
    public void OnlyStartTime_Passes()
    {
        _validator.TestValidate(Valid() with { StartTime = Start, EndTime = null }).ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void OnlyEndTime_Passes()
    {
        _validator.TestValidate(Valid() with { StartTime = null, EndTime = Start }).ShouldNotHaveAnyValidationErrors();
    }

    // ---------- User ids ----------

    [Fact]
    public void AssignedToUserId_Empty_Fails()
    {
        _validator.TestValidate(Valid() with { AssignedToUserId = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.AssignedToUserId)
            .WithErrorMessage("معرف المنفذ غير صالح");
    }

    [Fact]
    public void AssignedToUserId_Null_Passes()
    {
        _validator.TestValidate(Valid() with { AssignedToUserId = null })
            .ShouldNotHaveValidationErrorFor(x => x.AssignedToUserId);
    }

    [Fact]
    public void CreatedByUserId_Empty_Fails()
    {
        _validator.TestValidate(Valid() with { CreatedByUserId = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.CreatedByUserId)
            .WithErrorMessage("معرف المنشئ غير صالح");
    }

    [Fact]
    public void CreatedByUserId_Null_Passes()
    {
        _validator.TestValidate(Valid() with { CreatedByUserId = null })
            .ShouldNotHaveValidationErrorFor(x => x.CreatedByUserId);
    }

    // ---------- Several errors at once ----------

    [Fact]
    public void SeveralInvalidFields_ReportEachOne()
    {
        var query = new GetIssuesQuery(
            AssignedToUserId: Guid.Empty,
            CreatedByUserId: Guid.Empty,
            PageNumber: 0,
            Title: "  ",
            IssueStatus: (IssueStatus)9999,
            StartTime: Start,
            EndTime: Start.AddDays(-5));

        var result = _validator.TestValidate(query);

        result.ShouldHaveValidationErrorFor(x => x.PageNumber);
        result.ShouldHaveValidationErrorFor(x => x.AssignedToUserId);
        result.ShouldHaveValidationErrorFor(x => x.CreatedByUserId);
        result.ShouldHaveValidationErrorFor(x => x.Title);
        result.ShouldHaveValidationErrorFor(x => x.IssueStatus);
        result.ShouldHaveValidationErrorFor(x => x.EndTime);
    }
}
