using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Campaigns.UpdateSpreatsheetId;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Domain.Enums;
using Moq;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Campaigns.UpdateSpreadsheet;

public class UpdateSpreadsheetCommandHandlerTests
{
    private const string ExtractedId = "extracted-spreadsheet-id";

    private readonly Mock<ICampaignRepository> _campaignRepo = new();
    private readonly Mock<IGoogleSheetsService> _googleSheets = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();

    private readonly UpdateSpreadsheetCommand _command =
        new(Guid.NewGuid(), "https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit");

    public UpdateSpreadsheetCommandHandlerTests()
    {
        _googleSheets.Setup(g => g.GetSpreadsheetId(_command.Url)).Returns(ExtractedId);
        _unitOfWork.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>())).ReturnsAsync(1);
    }

    private UpdateSpreadsheetCommandHandler CreateHandler() =>
        new(_campaignRepo.Object, _googleSheets.Object, _unitOfWork.Object);

    private Task Handle(CancellationToken ct = default) => CreateHandler().Handle(_command, ct);

    private void SetupCampaign(Campaign? campaign) =>
        _campaignRepo
            .Setup(r => r.GetByIdAsync(_command.CampaignId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(campaign);

    private static Campaign CreateCampaign(CampaignStatus status, bool withSheet = false, string? spreadsheetId = null)
    {
        var campaign = new Campaign(Guid.NewGuid(), "Title", Guid.NewGuid(), Guid.NewGuid(), status);

        if (spreadsheetId is not null)
            campaign.UpdateSpreadsheetSheetId(spreadsheetId);

        campaign.ChangeStatus(status);

        if (withSheet)
            campaign.Sheets.Add(new Sheet(Guid.NewGuid(), "Existing", campaign.Id));

        return campaign;
    }

    private void VerifyNothingWasCheckedOrSaved()
    {
        _googleSheets.Verify(g => g.GetSpreadsheetId(It.IsAny<string>()), Times.Never);
        _googleSheets.Verify(g => g.CheckExistAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CampaignNotFound_ThrowsNotFound_WithCampaignIdInMessage()
    {
        SetupCampaign(null);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => Handle());

        Assert.Contains(_command.CampaignId.ToString(), ex.Message);
        VerifyNothingWasCheckedOrSaved();
    }

    [Theory]
    [InlineData(CampaignStatus.Approved)]
    [InlineData(CampaignStatus.InProgress)]
    public async Task CampaignAlreadyLinkedToSheets_ThrowsConflict_AndKeepsSpreadsheetId(CampaignStatus status)
    {
        var campaign = CreateCampaign(status, withSheet: true);
        SetupCampaign(campaign);

        await Assert.ThrowsAsync<ConflictException>(() => Handle());

        Assert.Null(campaign.SpreadsheetId);
        VerifyNothingWasCheckedOrSaved();
    }

    [Theory]
    [InlineData(CampaignStatus.New)]
    [InlineData(CampaignStatus.NeedsModification)]
    [InlineData(CampaignStatus.Completed)]
    [InlineData(CampaignStatus.Cancelled)]
    [InlineData(CampaignStatus.Rejected)]
    public async Task CampaignNotApprovedOrInProgress_ThrowsBadRequest_AndDoesNotChangeCampaign(CampaignStatus status)
    {
        var campaign = CreateCampaign(status);
        SetupCampaign(campaign);

        await Assert.ThrowsAsync<BadRequestException>(() => Handle());

        Assert.Null(campaign.SpreadsheetId);
        Assert.Equal(status, campaign.CampaignStatus);
        VerifyNothingWasCheckedOrSaved();
    }

    [Theory]
    [InlineData(CampaignStatus.Approved)]
    [InlineData(CampaignStatus.InProgress)]
    public async Task AllowedStatus_StoresExtractedSpreadsheetId_AndMovesCampaignToInProgress(CampaignStatus status)
    {
        var campaign = CreateCampaign(status);
        SetupCampaign(campaign);

        await Handle();

        Assert.Equal(ExtractedId, campaign.SpreadsheetId);
        Assert.Equal(CampaignStatus.InProgress, campaign.CampaignStatus);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task InProgressCampaignWithoutSheets_CanReplaceItsSpreadsheetId()
    {
        var campaign = CreateCampaign(CampaignStatus.InProgress, spreadsheetId: "old-id");
        SetupCampaign(campaign);

        await Handle();

        Assert.Equal(ExtractedId, campaign.SpreadsheetId);
    }

    [Fact]
    public async Task ExtractsIdFromUrl_AndChecksThatSpreadsheetExists()
    {
        SetupCampaign(CreateCampaign(CampaignStatus.Approved));

        await Handle();

        _googleSheets.Verify(g => g.GetSpreadsheetId(_command.Url), Times.Once);
        _googleSheets.Verify(g => g.CheckExistAsync(ExtractedId, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SpreadsheetDoesNotExist_PropagatesError_AndDoesNotSaveOrChangeCampaign()
    {
        var campaign = CreateCampaign(CampaignStatus.Approved);
        SetupCampaign(campaign);
        _googleSheets
            .Setup(g => g.CheckExistAsync(ExtractedId, It.IsAny<CancellationToken>()))
            .ThrowsAsync(new NotFoundException("الملف غير موجود"));

        await Assert.ThrowsAsync<NotFoundException>(() => Handle());

        Assert.Null(campaign.SpreadsheetId);
        Assert.Equal(CampaignStatus.Approved, campaign.CampaignStatus);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Handle_PassesCancellationToken_ToEveryDependency()
    {
        using var cts = new CancellationTokenSource();
        var token = cts.Token;
        SetupCampaign(CreateCampaign(CampaignStatus.Approved));

        await Handle(token);

        _campaignRepo.Verify(r => r.GetByIdAsync(_command.CampaignId, token), Times.Once);
        _googleSheets.Verify(g => g.CheckExistAsync(ExtractedId, token), Times.Once);
        _unitOfWork.Verify(u => u.SaveChangesAsync(token), Times.Once);
    }
}
