using CRM.AlMohtaref.Application.Features.Issues.UpdateIssueResolutionNote;
using FluentValidation.TestHelper;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues.UpdateIssueResolutionNote;

// Validator rules must match the database rules (IssueConfiguration): ResolutionNote is optional, max 2000.
public class UpdateIssueResolutionNoteCommandValidatorTests
{
    private readonly UpdateIssueResolutionNoteCommandValidator _validator = new();

    private const int NoteMax = 2000;

    // ---------- Builders ----------

    private static UpdateIssueResolutionNoteCommand Valid() => new(Guid.NewGuid(), "تم حل المشكلة");

    // ---------- Happy path ----------

    [Fact]
    public void ValidCommand_HasNoErrors()
    {
        _validator.TestValidate(Valid()).ShouldNotHaveAnyValidationErrors();
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Note_NullEmptyOrWhitespace_Passes(string? note)
    {
        _validator.TestValidate(Valid() with { ResolutionNote = note }).ShouldNotHaveAnyValidationErrors();
    }

    // ---------- Id ----------

    [Fact]
    public void Id_Empty_Fails()
    {
        _validator.TestValidate(Valid() with { Id = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.Id)
            .WithErrorMessage("معرف المشكلة مطلوب");
    }

    [Fact]
    public void Id_NonEmpty_Passes()
    {
        _validator.TestValidate(Valid() with { Id = Guid.NewGuid() })
            .ShouldNotHaveValidationErrorFor(x => x.Id);
    }

    // ---------- ResolutionNote ----------

    [Fact]
    public void Note_AtDbLimit_Passes()
    {
        _validator.TestValidate(Valid() with { ResolutionNote = new string('أ', NoteMax) })
            .ShouldNotHaveValidationErrorFor(x => x.ResolutionNote);
    }

    [Fact]
    public void Note_OneOverDbLimit_Fails()
    {
        _validator.TestValidate(Valid() with { ResolutionNote = new string('أ', NoteMax + 1) })
            .ShouldHaveValidationErrorFor(x => x.ResolutionNote)
            .WithErrorMessage("ملاحظة الحل يجب ألا تتجاوز 2000 حرف");
    }

    // ---------- Several errors at once ----------

    [Fact]
    public void IdAndNoteInvalid_ReportsBoth()
    {
        var result = _validator.TestValidate(new UpdateIssueResolutionNoteCommand(Guid.Empty, new string('أ', NoteMax + 1)));

        result.ShouldHaveValidationErrorFor(x => x.Id);
        result.ShouldHaveValidationErrorFor(x => x.ResolutionNote);
    }
}
