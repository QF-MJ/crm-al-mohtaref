using CRM.AlMohtaref.Application.Features.Questions;
using CRM.AlMohtaref.Application.Features.Questions.UpdateQuestion;
using CRM.AlMohtaref.Domain.Entities.Questions;
using FluentValidation.TestHelper;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Questions.UpdateQuestion;

public class UpdateQuestionCommandValidatorTests
{
    // Must match HasMaxLength(300) in OptionConfiguration
    private const int OptionTextMaxLength = 300;

    private readonly UpdateQuestionCommandValidator _validator = new();

    private static QuestionOptionCommand Option(string text = "Yes", List<Guid>? tagIds = null)
        => new(text, tagIds ?? [Guid.NewGuid()]);

    private static UpdateQuestionCommand ChoiceCommand(params QuestionOptionCommand[] options)
        => new(Guid.NewGuid(), Guid.NewGuid(), QuestionType.Choice, QuestionTarget.Student, null, [.. options]);

    private static UpdateQuestionCommand TextCommand(Guid? fieldId)
        => new(Guid.NewGuid(), Guid.NewGuid(), QuestionType.Text, QuestionTarget.Student, fieldId, null);

    [Fact]
    public void ValidChoiceCommand_HasNoErrors()
        => _validator.TestValidate(ChoiceCommand(Option("A"), Option("B")))
            .ShouldNotHaveAnyValidationErrors();

    [Fact]
    public void ValidTextCommand_HasNoErrors()
        => _validator.TestValidate(TextCommand(Guid.NewGuid()))
            .ShouldNotHaveAnyValidationErrors();

    [Fact]
    public void EmptySheetId_HasError()
        => _validator.TestValidate(ChoiceCommand(Option()) with { SheetId = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.SheetId);

    [Fact]
    public void EmptyQuestionId_HasError()
        => _validator.TestValidate(ChoiceCommand(Option()) with { QuestionId = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.QuestionId);

    [Theory]
    [InlineData(0)]
    [InlineData(99)]
    public void TypeOutsideEnum_HasError(int type)
        => _validator.TestValidate(ChoiceCommand(Option()) with { Type = (QuestionType)type })
            .ShouldHaveValidationErrorFor(x => x.Type);

    [Theory]
    [InlineData(0)]
    [InlineData(99)]
    public void TargetOutsideEnum_HasError(int target)
        => _validator.TestValidate(ChoiceCommand(Option()) with { Target = (QuestionTarget)target })
            .ShouldHaveValidationErrorFor(x => x.Target);

    [Fact]
    public void TextQuestionWithoutFieldId_HasError()
        => _validator.TestValidate(TextCommand(null))
            .ShouldHaveValidationErrorFor(x => x.FieldId);


    [Fact]
    public void TextQuestionWithEmptyGuidFieldId_HasError()
        => _validator.TestValidate(TextCommand(Guid.Empty))
            .ShouldHaveValidationErrorFor(x => x.FieldId);

    [Fact]
    public void TextQuestionWithOptions_HasError()
        => _validator.TestValidate(TextCommand(Guid.NewGuid()) with { Options = [Option()] })
            .ShouldHaveValidationErrorFor(x => x.Options);

    [Fact]
    public void ChoiceQuestionWithFieldId_HasError()
        => _validator.TestValidate(ChoiceCommand(Option()) with { FieldId = Guid.NewGuid() })
            .ShouldHaveValidationErrorFor(x => x.FieldId);

    [Theory]
    [InlineData(QuestionType.Choice)]
    [InlineData(QuestionType.MultipleChoice)]
    [InlineData(QuestionType.Boolean)]
    public void NonTextQuestionWithNullOptions_HasError(QuestionType type)
        => _validator.TestValidate(ChoiceCommand() with { Type = type, Options = null })
            .ShouldHaveValidationErrorFor(x => x.Options);

    [Fact]
    public void ChoiceQuestionWithEmptyOptions_HasError()
        => _validator.TestValidate(ChoiceCommand())
            .ShouldHaveValidationErrorFor(x => x.Options);

    [Fact]
    public void NullOptionItem_HasErrorInsteadOfThrowing()
    {
        var result = _validator.TestValidate(ChoiceCommand(Option(), null!));

        Assert.False(result.IsValid);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void MissingOptionText_HasError(string? text)
        => _validator.TestValidate(ChoiceCommand(Option(text!)))
            .ShouldHaveValidationErrorFor("Options[0].OptionText");

    [Fact]
    public void OptionTextAtMaxLength_HasNoErrors()
        => _validator.TestValidate(ChoiceCommand(Option(new string('a', OptionTextMaxLength))))
            .ShouldNotHaveAnyValidationErrors();


    [Fact]
    public void OptionTextOverMaxLength_HasError()
        => _validator.TestValidate(ChoiceCommand(Option(new string('a', OptionTextMaxLength + 1))))
            .ShouldHaveValidationErrorFor("Options[0].OptionText");

    // Options.OptionText has a unique index
    [Theory]
    [InlineData("Yes", "Yes")]
    [InlineData("Yes", "YES")]
    [InlineData("Yes", "  Yes  ")]
    public void DuplicateOptionTexts_HasError(string first, string second)
        => _validator.TestValidate(ChoiceCommand(Option(first), Option(second)))
            .ShouldHaveValidationErrorFor(x => x.Options);

    [Fact]
    public void NullTagIds_HasError()
        => _validator.TestValidate(ChoiceCommand(new QuestionOptionCommand("A", null!)))
            .ShouldHaveValidationErrorFor("Options[0].TagIds");

    [Fact]
    public void EmptyTagIds_HasError()
        => _validator.TestValidate(ChoiceCommand(Option(tagIds: [])))
            .ShouldHaveValidationErrorFor("Options[0].TagIds");

    // OptionTags.TagId is a foreign key to Tags
    [Fact]
    public void EmptyGuidTagId_HasError()
        => _validator.TestValidate(ChoiceCommand(Option(tagIds: [Guid.Empty])))
            .ShouldHaveValidationErrorFor("Options[0].TagIds[0]");

    [Theory]
    [InlineData(1, true)]
    [InlineData(2, true)]
    [InlineData(3, false)]
    public void BooleanQuestion_AllowsOneOrTwoOptions(int count, bool expected)
    {
        var options = Enumerable.Range(1, count).Select(i => Option($"Option {i}")).ToArray();

        var result = _validator.TestValidate(ChoiceCommand(options) with { Type = QuestionType.Boolean });

        Assert.Equal(expected, result.IsValid);
    }
}
