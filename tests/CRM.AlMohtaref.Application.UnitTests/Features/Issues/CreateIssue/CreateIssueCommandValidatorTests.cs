using CRM.AlMohtaref.Application.Features.Issues.CreateIssue;
using FluentValidation.TestHelper;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues.CreateIssue;

// Validator rules must match the database rules (IssueConfiguration): Title required, max 200 / Description max 2000.
public class CreateIssueCommandValidatorTests
{
    private readonly CreateIssueCommandValidator _validator = new();

    private const int TitleMax = 200;
    private const int DescriptionMax = 2000;

    // ---------- Builders ----------

    private static CreateIssueCommand Valid() => new("عنوان المشكلة", "وصف المشكلة");

    // ---------- Happy path ----------

    [Fact]
    public void ValidCommand_HasNoErrors()
    {
        _validator.TestValidate(Valid()).ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void NullDescription_HasNoErrors()
    {
        _validator.TestValidate(Valid() with { Description = null }).ShouldNotHaveAnyValidationErrors();
    }

    // ---------- Title ----------

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Title_NullEmptyOrWhitespace_Fails(string? title)
    {
        _validator.TestValidate(Valid() with { Title = title! })
            .ShouldHaveValidationErrorFor(x => x.Title)
            .WithErrorMessage("عنوان المشكلة مطلوب");
    }

    [Fact]
    public void Title_Empty_ReportsOnlyOneError()
    {
        var result = _validator.TestValidate(Valid() with { Title = "" });

        Assert.Single(result.Errors);
    }

    [Fact]
    public void Title_AtDbLimit_Passes()
    {
        _validator.TestValidate(Valid() with { Title = new string('أ', TitleMax) })
            .ShouldNotHaveValidationErrorFor(x => x.Title);
    }

    [Fact]
    public void Title_OneOverDbLimit_Fails()
    {
        _validator.TestValidate(Valid() with { Title = new string('أ', TitleMax + 1) })
            .ShouldHaveValidationErrorFor(x => x.Title)
            .WithErrorMessage("عنوان المشكلة يجب ألا يتجاوز 200 حرف");
    }

    // ---------- Description ----------

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Description_NullEmptyOrWhitespace_Passes(string? description)
    {
        _validator.TestValidate(Valid() with { Description = description })
            .ShouldNotHaveValidationErrorFor(x => x.Description);
    }

    [Fact]
    public void Description_AtDbLimit_Passes()
    {
        _validator.TestValidate(Valid() with { Description = new string('أ', DescriptionMax) })
            .ShouldNotHaveValidationErrorFor(x => x.Description);
    }

    [Fact]
    public void Description_OneOverDbLimit_Fails()
    {
        _validator.TestValidate(Valid() with { Description = new string('أ', DescriptionMax + 1) })
            .ShouldHaveValidationErrorFor(x => x.Description)
            .WithErrorMessage("وصف المشكلة يجب ألا يتجاوز 2000 حرف");
    }

    // ---------- Several errors at once ----------

    [Fact]
    public void TitleAndDescriptionInvalid_ReportsBoth()
    {
        var result = _validator.TestValidate(new CreateIssueCommand("", new string('أ', DescriptionMax + 1)));

        result.ShouldHaveValidationErrorFor(x => x.Title);
        result.ShouldHaveValidationErrorFor(x => x.Description);
    }
}
