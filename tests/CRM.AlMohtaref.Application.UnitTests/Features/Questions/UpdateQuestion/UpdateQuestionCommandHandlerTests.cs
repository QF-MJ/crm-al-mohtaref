using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Questions;
using CRM.AlMohtaref.Application.Features.Questions.UpdateQuestion;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Questions;
using Moq;
using System.ComponentModel;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Questions.UpdateQuestion;

public class UpdateQuestionCommandHandlerTests
{
    private const string Hash = "new-hash";

    private readonly Mock<IQuestionSheetRepository> _sheets = new();
    private readonly Mock<IQuestionConfigurationRepository> _configurations = new();
    private readonly Mock<IOptionRepository> _options = new();
    private readonly Mock<IOptionSetRepository> _optionSets = new();
    private readonly Mock<IOptionSetHashService> _hashService = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();

    private readonly Guid _sheetId = Guid.NewGuid();
    private readonly Guid _questionId = Guid.NewGuid();
    private readonly Guid _currentConfigurationId = Guid.NewGuid();

    public UpdateQuestionCommandHandlerTests()
    {
        _options.Setup(r => r.GetByTextsWithTagsAsync(It.IsAny<List<string>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Option>());
        _hashService.Setup(s => s.ComputeHash(It.IsAny<List<Guid>>())).Returns(Hash);
        _optionSets.Setup(r => r.GetIdByHashAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((Guid?)null);
    }

    // ---------- Arrange helpers ----------

    private UpdateQuestionCommandHandler CreateHandler() => new(
        _sheets.Object, _configurations.Object, _options.Object,
        _optionSets.Object, _hashService.Object, _unitOfWork.Object);

    // Navigation properties and ids have private setters (normally filled by EF)
    private static void Set(object target, string property, object? value)
        => target.GetType().GetProperty(property)!.SetValue(target, value);

    private QuestionSheet ArrangeLink(OptionSet? optionSet = null)
    {
        var question = new Question("Question", _currentConfigurationId);
        Set(question, nameof(Question.Id), _questionId);

        var link = new QuestionSheet(_questionId, _sheetId, optionSet?.Id);
        Set(link, nameof(QuestionSheet.Id), Guid.NewGuid());
        Set(link, nameof(QuestionSheet.Question), question);
        Set(link, nameof(QuestionSheet.OptionSet), optionSet);

        _sheets.Setup(r => r.GetBySheetAndQuestionAsync(_sheetId, _questionId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(link);

        return link;
    }

    private void ArrangeConfiguration(Guid? configurationId)
        => _configurations.Setup(r => r.FindIdAsync(It.IsAny<QuestionType>(), It.IsAny<QuestionTarget>(),
                It.IsAny<Guid?>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(configurationId);

    private void ArrangeQuestionUsedByOtherSheets(bool used)
        => _sheets.Setup(r => r.IsUsedByOtherSheetsAsync(_sheetId, _questionId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(used);

    private void ArrangeOptionSetShared(OptionSet set, QuestionSheet link, bool shared)
        => _optionSets.Setup(r => r.IsUsedByOtherAsync(set.Id, link.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(shared);

    private UpdateQuestionCommand ChoiceCommand(params string[] texts) => new(
        _sheetId, _questionId, QuestionType.Choice, QuestionTarget.Student, null,
        texts.Select(t => new QuestionOptionCommand(t, [Guid.NewGuid()])).ToList());

    private UpdateQuestionCommand TextCommand() => new(
        _sheetId, _questionId, QuestionType.Text, QuestionTarget.Student, Guid.NewGuid(), null);

    private Task Handle(UpdateQuestionCommand command)
        => CreateHandler().Handle(command, CancellationToken.None);

    private void VerifySaved(Times times)
        => _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), times);

    // ---------- Guard rules ----------

    [Fact]
    public async Task QuestionNotLinkedToSheet_ThrowsNotFound_AndDoesNotSave()
    {
        await Assert.ThrowsAsync<NotFoundException>(() => Handle(ChoiceCommand("A")));

        VerifySaved(Times.Never());
    }

    [Fact]
    public async Task NoMatchingConfiguration_ThrowsNotFound_AndDoesNotSave()
    {
        ArrangeLink();
        ArrangeConfiguration(null);

        await Assert.ThrowsAsync<NotFoundException>(() => Handle(ChoiceCommand("A")));

        VerifySaved(Times.Never());
    }

    [Fact]
    public async Task ChangingConfigurationOfSharedQuestion_ThrowsConflict_AndChangesNothing()
    {
        var link = ArrangeLink();
        ArrangeConfiguration(Guid.NewGuid());
        ArrangeQuestionUsedByOtherSheets(true);

        await Assert.ThrowsAsync<ConflictException>(() => Handle(ChoiceCommand("A")));

        Assert.Equal(_currentConfigurationId, link.Question.ConfigurationId);
        _options.Verify(r => r.Add(It.IsAny<Option>()), Times.Never());
        VerifySaved(Times.Never());
    }

    [Fact]
    public async Task ChangingConfigurationOfUnsharedQuestion_UpdatesConfiguration()
    {
        var link = ArrangeLink();
        var newConfigurationId = Guid.NewGuid();
        ArrangeConfiguration(newConfigurationId);
        ArrangeQuestionUsedByOtherSheets(false);

        await Handle(TextCommand());

        Assert.Equal(newConfigurationId, link.Question.ConfigurationId);
        VerifySaved(Times.Once());
    }

    [Fact]
    public async Task SharedQuestionWithSameConfiguration_CanStillChangeOptions()
    {
        var link = ArrangeLink();
        ArrangeConfiguration(_currentConfigurationId);
        ArrangeQuestionUsedByOtherSheets(true);

        await Handle(ChoiceCommand("A"));

        Assert.NotNull(link.OptionSetId);
        VerifySaved(Times.Once());
    }

    // ---------- Options ----------

    [Fact]
    public async Task NewOptions_AreTrimmed_Added_AndPutInNewSet()
    {
        var link = ArrangeLink();
        ArrangeConfiguration(_currentConfigurationId);
        var added = new List<Option>();
        OptionSet? addedSet = null;
        _options.Setup(r => r.Add(It.IsAny<Option>())).Callback<Option>(added.Add);
        _optionSets.Setup(r => r.Add(It.IsAny<OptionSet>())).Callback<OptionSet>(s => addedSet = s);

        await Handle(ChoiceCommand("  A  ", "B"));

        Assert.Equal(new[] { "A", "B" }, added.Select(o => o.OptionText));
        Assert.NotNull(addedSet);
        Assert.Equal(Hash, addedSet.ContentHash);
        Assert.Equal(added.Select(o => o.Id), addedSet.Items.Select(i => i.OptionId));
        Assert.Equal(addedSet.Id, link.OptionSetId);
        VerifySaved(Times.Once());
    }

    [Fact]
    public async Task ExistingOption_IsReusedIgnoringCase_AndTagsAreSynced()
    {
        ArrangeLink();
        ArrangeConfiguration(_currentConfigurationId);
        var oldTagId = Guid.NewGuid();
        var newTagId = Guid.NewGuid();
        var existing = new Option("Yes");
        existing.SyncTags([oldTagId]);
        _options.Setup(r => r.GetByTextsWithTagsAsync(It.IsAny<List<string>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Option> { existing });

        var command = ChoiceCommand() with { Options = [new("YES", [newTagId, newTagId])] };
        await Handle(command);

        _options.Verify(r => r.Add(It.IsAny<Option>()), Times.Never());
        Assert.Equal(newTagId, Assert.Single(existing.OptionTags).TagId);
    }

    // ---------- Option set reuse / update / cleanup ----------

    [Theory]
    [InlineData(false, 1)]
    [InlineData(true, 0)]
    public async Task MatchingSetExists_IsReused_AndOldSetDeletedOnlyIfUnshared(bool oldShared, int deletes)
    {
        var oldSet = new OptionSet("old-hash");
        var link = ArrangeLink(oldSet);
        ArrangeConfiguration(_currentConfigurationId);
        ArrangeOptionSetShared(oldSet, link, oldShared);
        var matchingId = Guid.NewGuid();
        _optionSets.Setup(r => r.GetIdByHashAsync(Hash, It.IsAny<CancellationToken>())).ReturnsAsync(matchingId);

        await Handle(ChoiceCommand("A"));

        Assert.Equal(matchingId, link.OptionSetId);
        _optionSets.Verify(r => r.Add(It.IsAny<OptionSet>()), Times.Never());
        _optionSets.Verify(r => r.Delete(oldSet), Times.Exactly(deletes));
        VerifySaved(Times.Once());
    }

    [Fact]
    public async Task SameContentAsCurrentSet_KeepsCurrentSet()
    {
        var currentSet = new OptionSet(Hash);
        var link = ArrangeLink(currentSet);
        ArrangeConfiguration(_currentConfigurationId);
        _optionSets.Setup(r => r.GetIdByHashAsync(Hash, It.IsAny<CancellationToken>())).ReturnsAsync(currentSet.Id);

        await Handle(ChoiceCommand("A"));

        Assert.Equal(currentSet.Id, link.OptionSetId);
        _optionSets.Verify(r => r.Add(It.IsAny<OptionSet>()), Times.Never());
        _optionSets.Verify(r => r.Delete(It.IsAny<OptionSet>()), Times.Never());
    }

    [Fact]
    public async Task UnsharedCurrentSet_IsUpdatedInPlace()
    {
        var oldOptionId = Guid.NewGuid();
        var currentSet = OptionSet.Create("old-hash", [oldOptionId]);
        var link = ArrangeLink(currentSet);
        ArrangeConfiguration(_currentConfigurationId);
        ArrangeOptionSetShared(currentSet, link, false);

        await Handle(ChoiceCommand("A"));

        Assert.Equal(currentSet.Id, link.OptionSetId);
        Assert.Equal(Hash, currentSet.ContentHash);
        Assert.NotEqual(oldOptionId, Assert.Single(currentSet.Items).OptionId);
        _optionSets.Verify(r => r.Add(It.IsAny<OptionSet>()), Times.Never());
        _optionSets.Verify(r => r.Delete(It.IsAny<OptionSet>()), Times.Never());
        VerifySaved(Times.Once());
    }

    [Fact]
    public async Task SharedCurrentSet_IsLeftUntouched_AndNewSetIsCreated()
    {
        var oldOptionId = Guid.NewGuid();
        var currentSet = OptionSet.Create("old-hash", [oldOptionId]);
        var link = ArrangeLink(currentSet);
        ArrangeConfiguration(_currentConfigurationId);
        ArrangeOptionSetShared(currentSet, link, true);

        await Handle(ChoiceCommand("A"));

        Assert.NotEqual(currentSet.Id, link.OptionSetId);
        Assert.Equal("old-hash", currentSet.ContentHash);
        Assert.Equal(oldOptionId, Assert.Single(currentSet.Items).OptionId);
        _optionSets.Verify(r => r.Add(It.Is<OptionSet>(s => s.Id == link.OptionSetId)), Times.Once());
        _optionSets.Verify(r => r.Delete(It.IsAny<OptionSet>()), Times.Never());
    }

    [Theory]
    [InlineData(false, 1)]
    [InlineData(true, 0)]
    public async Task ChangingToText_ClearsSet_AndDeletesItOnlyIfUnshared(bool shared, int deletes)
    {
        var oldSet = new OptionSet("old-hash");
        var link = ArrangeLink(oldSet);
        ArrangeConfiguration(Guid.NewGuid());
        ArrangeQuestionUsedByOtherSheets(false);
        ArrangeOptionSetShared(oldSet, link, shared);

        await Handle(TextCommand());

        Assert.Null(link.OptionSetId);
        _optionSets.Verify(r => r.Delete(oldSet), Times.Exactly(deletes));
        VerifySaved(Times.Once());
    }
}
