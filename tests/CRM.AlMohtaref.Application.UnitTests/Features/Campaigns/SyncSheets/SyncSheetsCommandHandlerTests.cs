using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Campaigns.SyncSheets;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Domain.Enums;
using Moq;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Campaigns.SyncSheets;

public class SyncSheetsCommandHandlerTests
{
    private const string SpreadsheetId = "spreadsheet-id";

    private readonly Mock<ICampaignRepository> _campaignRepo = new();
    private readonly Mock<IGoogleSheetsService> _googleSheets = new();
    private readonly Mock<IQuestionRepository> _questionRepo = new();
    private readonly Mock<IQuestionSheetRepository> _questionSheetRepo = new();
    private readonly Mock<ISheetRepository> _sheetRepo = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();

    private readonly SyncSheetsCommand _command = new(Guid.NewGuid());

    private readonly List<Sheet> _addedSheets = new();
    private readonly List<Question> _addedQuestions = new();
    private readonly List<QuestionSheet> _addedQuestionSheets = new();
    private readonly Dictionary<string, IQuestionRepository.MatchedQuestionResult> _existing =
        new(StringComparer.OrdinalIgnoreCase);

    public SyncSheetsCommandHandlerTests()
    {
        _sheetRepo.Setup(r => r.Add(It.IsAny<Sheet>())).Callback<Sheet>(s => _addedSheets.Add(s));
        _questionRepo.Setup(r => r.Add(It.IsAny<Question>())).Callback<Question>(q => _addedQuestions.Add(q));
        _questionSheetRepo.Setup(r => r.Add(It.IsAny<QuestionSheet>())).Callback<QuestionSheet>(q => _addedQuestionSheets.Add(q));
        _unitOfWork.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>())).ReturnsAsync(1);

        _questionRepo
            .Setup(r => r.GetMatchedQuestionsAsync(It.IsAny<Guid>(), It.IsAny<IEnumerable<string>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(_existing);
    }

    private SyncSheetsCommandHandler CreateHandler() =>
        new(_campaignRepo.Object, _googleSheets.Object, _questionRepo.Object,
            _questionSheetRepo.Object, _sheetRepo.Object, _unitOfWork.Object);

    private Task Handle(CancellationToken ct = default) => CreateHandler().Handle(_command, ct);

    private static Campaign CreateCampaign(string? spreadsheetId, params string[] existingSheetNames)
    {
        var campaign = new Campaign(Guid.NewGuid(), "Title", Guid.NewGuid(), Guid.NewGuid(), CampaignStatus.InProgress);

        if (spreadsheetId is not null)
            campaign.UpdateSpreadsheetSheetId(spreadsheetId);

        foreach (var name in existingSheetNames)
            campaign.Sheets.Add(new Sheet(Guid.NewGuid(), name, campaign.Id));

        return campaign;
    }

    private void SetupCampaign(Campaign? campaign) =>
        _campaignRepo
            .Setup(r => r.GetByIdAsync(_command.CampaignId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(campaign);

    private void SetupSheetNames(List<string>? names) =>
        _googleSheets
            .Setup(g => g.GetSheetNames(SpreadsheetId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(names);

    private void SetupQuestions(params (string Sheet, string[] Questions)[] sheets)
    {
        var dict = sheets.ToDictionary(s => s.Sheet, s => (IList<string>)s.Questions.ToList());

        _googleSheets
            .Setup(g => g.GetQuestionsBatchAsync(SpreadsheetId, It.IsAny<List<string>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(dict);
    }

    private void Arrange(params (string Sheet, string[] Questions)[] sheets)
    {
        SetupCampaign(CreateCampaign(SpreadsheetId));
        SetupSheetNames(sheets.Select(s => s.Sheet).ToList());
        SetupQuestions(sheets);
    }

    [Fact]
    public async Task CampaignNotFound_ThrowsNotFound_AndDoesNothingElse()
    {
        SetupCampaign(null);

        await Assert.ThrowsAsync<NotFoundException>(() => Handle());

        _googleSheets.VerifyNoOtherCalls();
        _sheetRepo.Verify(r => r.Add(It.IsAny<Sheet>()), Times.Never);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public async Task MissingSpreadsheetId_ThrowsBadRequest_AndDoesNotCallGoogle(string? spreadsheetId)
    {
        SetupCampaign(CreateCampaign(spreadsheetId));

        await Assert.ThrowsAsync<BadRequestException>(() => Handle());

        _googleSheets.VerifyNoOtherCalls();
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task GoogleReturnsNullSheetNames_ReturnsWithoutSaving()
    {
        SetupCampaign(CreateCampaign(SpreadsheetId));
        SetupSheetNames(null);

        await Handle();

        _googleSheets.Verify(g => g.GetQuestionsBatchAsync(It.IsAny<string>(), It.IsAny<List<string>>(), It.IsAny<CancellationToken>()), Times.Never);
        _sheetRepo.Verify(r => r.Add(It.IsAny<Sheet>()), Times.Never);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task NoSheetsInGoogleFile_ReturnsWithoutSaving()
    {
        SetupCampaign(CreateCampaign(SpreadsheetId));
        SetupSheetNames(new List<string>());

        await Handle();

        _googleSheets.Verify(g => g.GetQuestionsBatchAsync(It.IsAny<string>(), It.IsAny<List<string>>(), It.IsAny<CancellationToken>()), Times.Never);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task AllSheetsAlreadySynced_ReturnsWithoutQueryingOrSaving()
    {
        SetupCampaign(CreateCampaign(SpreadsheetId, "A", "B"));
        SetupSheetNames(new List<string> { "A", "B" });

        await Handle();

        _googleSheets.Verify(g => g.GetQuestionsBatchAsync(It.IsAny<string>(), It.IsAny<List<string>>(), It.IsAny<CancellationToken>()), Times.Never);
        _sheetRepo.Verify(r => r.Add(It.IsAny<Sheet>()), Times.Never);
        _questionRepo.Verify(r => r.Add(It.IsAny<Question>()), Times.Never);
        _questionSheetRepo.Verify(r => r.Add(It.IsAny<QuestionSheet>()), Times.Never);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task OnlyNewSheetNames_AreRequestedFromGoogle()
    {
        SetupCampaign(CreateCampaign(SpreadsheetId, "A"));
        SetupSheetNames(new List<string> { "A", "B", "C" });
        SetupQuestions(("B", new[] { "q1" }), ("C", new[] { "q2" }));

        await Handle();

        _googleSheets.Verify(g => g.GetQuestionsBatchAsync(
            SpreadsheetId,
            It.Is<List<string>>(l => l.SequenceEqual(new[] { "B", "C" })),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreatesOneSheetPerNewSheetName_ForTheRequestedCampaign()
    {
        Arrange(("S1", new[] { "q1" }), ("S2", new[] { "q2" }));

        await Handle();

        Assert.Equal(new[] { "S1", "S2" }, _addedSheets.Select(s => s.Name).OrderBy(n => n));
        Assert.All(_addedSheets, s =>
        {
            Assert.Equal(_command.CampaignId, s.CampaignId);
            Assert.NotEqual(Guid.Empty, s.Id);
        });
    }

    [Fact]
    public async Task Questions_AreTrimmed_WithoutBlanks_AndDeduplicatedIgnoringCase()
    {
        Arrange(("S", new[] { "  س1  ", "س1", "", "   ", "Q", " q " }));

        await Handle();

        Assert.Equal(new[] { "س1", "Q" }, _addedQuestions.Select(q => q.Text));
        Assert.Equal(2, _addedQuestionSheets.Count);
    }

    [Fact]
    public async Task ExistingQuestionsLookup_ReceivesDistinctQuestionsAcrossSheets()
    {
        Arrange(("S1", new[] { "a", "b" }), ("S2", new[] { "B", "c" }));

        await Handle();

        _questionRepo.Verify(r => r.GetMatchedQuestionsAsync(
            _command.CampaignId,
            It.Is<List<string>>(l => l.Count == 3 && l.Contains("a") && l.Contains("b") && l.Contains("c")),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ExistingQuestion_IsReused_WithItsOptionSet()
    {
        var existingQuestion = new Question(Guid.NewGuid(), "old");
        var optionSetId = Guid.NewGuid();
        var configurationId = Guid.NewGuid();
        Arrange(("S", new[] { "old" }));
        _existing["old"] = new IQuestionRepository.MatchedQuestionResult(existingQuestion, optionSetId, configurationId);

        await Handle();

        Assert.Empty(_addedQuestions);
        var link = Assert.Single(_addedQuestionSheets);
        Assert.Equal(existingQuestion.Id, link.QuestionId);
        Assert.Equal(optionSetId, link.OptionSetId);
        Assert.Equal(configurationId, link.ConfigurationId);
        Assert.Equal(_addedSheets.Single().Id, link.SheetId);
    }


    [Fact]
    public async Task ExistingQuestionWithoutOptionSet_IsLinkedWithNullOptionSet()
    {
        var existingQuestion = new Question(Guid.NewGuid(), "free text");
        _existing["free text"] = new IQuestionRepository.MatchedQuestionResult(existingQuestion, null, null);
        Arrange(("S", new[] { "free text" }));

        await Handle();

        var link = Assert.Single(_addedQuestionSheets);
        Assert.Equal(existingQuestion.Id, link.QuestionId);
        Assert.Null(link.OptionSetId);
        Assert.Null(link.ConfigurationId);
    }

    [Fact]
    public async Task NewQuestion_IsAdded_AndLinkedToItsSheetWithoutOptionSet()
    {
        Arrange(("S", new[] { "brand new" }));

        await Handle();

        var question = Assert.Single(_addedQuestions);
        Assert.Equal("brand new", question.Text);
        Assert.NotEqual(Guid.Empty, question.Id);

        var link = Assert.Single(_addedQuestionSheets);
        Assert.Equal(question.Id, link.QuestionId);
        Assert.Equal(_addedSheets.Single().Id, link.SheetId);
        Assert.Null(link.OptionSetId);
    }

    [Fact]
    public async Task SameNewQuestionInTwoSheets_IsCreatedOnce_AndLinkedToBoth()
    {
        Arrange(("S1", new[] { "shared", "only1" }), ("S2", new[] { "shared" }));

        await Handle();

        var s1 = _addedSheets.Single(s => s.Name == "S1");
        var s2 = _addedSheets.Single(s => s.Name == "S2");
        var shared = Assert.Single(_addedQuestions, q => q.Text == "shared");
        var only1 = Assert.Single(_addedQuestions, q => q.Text == "only1");

        Assert.Equal(2, _addedQuestions.Count);
        Assert.Equal(3, _addedQuestionSheets.Count);
        Assert.Contains(_addedQuestionSheets, x => x.SheetId == s1.Id && x.QuestionId == shared.Id);
        Assert.Contains(_addedQuestionSheets, x => x.SheetId == s1.Id && x.QuestionId == only1.Id);
        Assert.Contains(_addedQuestionSheets, x => x.SheetId == s2.Id && x.QuestionId == shared.Id);
    }

    [Fact]
    public async Task SheetWithOnlyBlankQuestions_IsStillCreated_WithoutQuestions()
    {
        Arrange(("S", new[] { "", "   " }));

        await Handle();

        Assert.Equal("S", Assert.Single(_addedSheets).Name);
        Assert.Empty(_addedQuestions);
        Assert.Empty(_addedQuestionSheets);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SavesExactlyOnce_AfterEverythingIsAdded()
    {
        Arrange(("S1", new[] { "a", "b" }), ("S2", new[] { "c" }));
        int sheetsAtSave = -1, questionsAtSave = -1, linksAtSave = -1;
        _unitOfWork
            .Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .Callback(() =>
            {
                sheetsAtSave = _addedSheets.Count;
                questionsAtSave = _addedQuestions.Count;
                linksAtSave = _addedQuestionSheets.Count;
            })
            .ReturnsAsync(1);

        await Handle();

        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
        Assert.Equal(2, sheetsAtSave);
        Assert.Equal(3, questionsAtSave);
        Assert.Equal(3, linksAtSave);
    }

    [Fact]
    public async Task Handle_PassesCancellationToken_ToEveryDependency()
    {
        using var cts = new CancellationTokenSource();
        var token = cts.Token;
        Arrange(("S", new[] { "q" }));

        await Handle(token);

        _campaignRepo.Verify(r => r.GetByIdAsync(_command.CampaignId, token), Times.Once);
        _googleSheets.Verify(g => g.GetSheetNames(SpreadsheetId, token), Times.Once);
        _googleSheets.Verify(g => g.GetQuestionsBatchAsync(SpreadsheetId, It.IsAny<List<string>>(), token), Times.Once);
        _questionRepo.Verify(r => r.GetMatchedQuestionsAsync(_command.CampaignId, It.IsAny<List<string>>(), token), Times.Once);
        _unitOfWork.Verify(u => u.SaveChangesAsync(token), Times.Once);
    }
}
