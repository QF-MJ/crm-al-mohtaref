using CRM.AlMohtaref.Application.Features.Issues.CreateIssue;
using CRM.AlMohtaref.Application.Features.Tasks.CreateTask;
using CRM.AlMohtaref.Domain.Enums;
using FluentValidation.TestHelper;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues.CreateIssue;

// Validator rules must match the database rules (IssueConfiguration): Title required, max 200 / Description max 2000.
public class CreateIssueCommandValidatorTests
{
    private readonly CreateIssueCommandValidator _validator = new();

    private const int TitleMax = 200;
    private const int DescriptionMax = 2000;

    // ---------- Builders ----------

    private static CreateIssueCommand Valid() => new(
        Title: "عنوان المشكلة",
        Description: "وصف المشكلة",
        IssueType: IssueType.Course,
        StartTime: new DateTime(2026, 12, 24, 10, 0, 0, DateTimeKind.Utc),
        EndTime: new DateTime(2026, 12, 24, 12, 0, 0, DateTimeKind.Utc),
        AssignedToUserId: Guid.NewGuid(),
        SubTasks: [new CreateSubTaskItemCommand(Guid.NewGuid(), [Guid.NewGuid()])]);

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

    [Fact]
    public void InstructorIssue_WithoutSubTasks_HasNoErrors()
    {
        var cmd = Valid() with { IssueType = IssueType.Instructor, SubTasks = null };

        _validator.TestValidate(cmd).ShouldNotHaveAnyValidationErrors();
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

    // ---------- IssueType & SubTasks ----------

    [Fact]
    public void InvalidIssueType_Fails()
    {
        _validator.TestValidate(Valid() with { IssueType = (IssueType)999 })
            .ShouldHaveValidationErrorFor(x => x.IssueType)
            .WithErrorMessage("نوع المشكلة غير صالح");
    }

    [Theory]
    [InlineData(IssueType.Course)]
    [InlineData(IssueType.Group)]
    [InlineData(IssueType.Session)]
    [InlineData(IssueType.Subscription)]
    [InlineData(IssueType.Payment)]
    [InlineData(IssueType.Student)]
    public void StudentRelatedIssue_WithoutSubTasks_Fails(IssueType issueType)
    {
        _validator.TestValidate(Valid() with { IssueType = issueType, SubTasks = null })
            .ShouldHaveValidationErrorFor(x => x.SubTasks)
            .WithErrorMessage("يجب تحديد عميل وطالب لهذا النوع من المشاكل");

        _validator.TestValidate(Valid() with { IssueType = issueType, SubTasks = [] })
            .ShouldHaveValidationErrorFor(x => x.SubTasks);
    }

    [Fact]
    public void InstructorIssue_WithSubTasks_Fails()
    {
        _validator.TestValidate(Valid() with { IssueType = IssueType.Instructor })
            .ShouldHaveValidationErrorFor(x => x.SubTasks)
            .WithErrorMessage("مشكلة المدرّس لا ترتبط بعملاء، يجب ألا تحتوي على مهام فرعية");
    }

    // ---------- Several errors at once ----------

    [Fact]
    public void TitleAndDescriptionInvalid_ReportsBoth()
    {
        var result = _validator.TestValidate(Valid() with
        {
            Title = "",
            Description = new string('أ', DescriptionMax + 1)
        });

        result.ShouldHaveValidationErrorFor(x => x.Title);
        result.ShouldHaveValidationErrorFor(x => x.Description);
    }
}
