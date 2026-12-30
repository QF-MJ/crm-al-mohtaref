using CRM.AlMohtaref.Application.Features.Notes;
using CRM.AlMohtaref.Application.Features.Notes.CreateNote;
using CRM.AlMohtaref.Domain.Enums;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Notes.CreateNote;

public class CreateNoteCommandValidatorTests
{
    private readonly CreateNoteCommandValidator _validator = new();

    private const int DbMaxTextLength = 2000;

    [Fact]
    public void ValidCommand_Passes() =>
        Assert.True(_validator.Validate(new CreateNoteCommand(Guid.NewGuid(), "ملاحظة", NoteSource.Contact)).IsValid);

    [Fact]
    public void EmptyContactId_IsInvalid() =>
        Assert.True(_validator.Validate(new CreateNoteCommand(Guid.Empty, "ملاحظة", NoteSource.Contact)).HasErrorFor("ContactId"));

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public void EmptyOrWhitespaceText_IsInvalid(string? text) =>
        Assert.True(_validator.Validate(new CreateNoteCommand(Guid.NewGuid(), text!, NoteSource.Contact)).HasErrorFor("Text"));

    [Fact]
    public void TextAtDbMaxLength_IsValid() =>
        Assert.False(_validator.Validate(
            new CreateNoteCommand(Guid.NewGuid(), new string('أ', DbMaxTextLength), NoteSource.Contact)).HasErrorFor("Text"));

    [Fact]
    public void TextExceedingDbMaxLength_IsInvalid() =>
        Assert.True(_validator.Validate(
            new CreateNoteCommand(Guid.NewGuid(), new string('أ', DbMaxTextLength + 1), NoteSource.Contact)).HasErrorFor("Text"));
}