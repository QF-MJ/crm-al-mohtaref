using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Enums;
using Moq;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Contacts.ImportContacts;

public class ImportContactsCommandHandlerTests
{
    private const string MissingSpreadsheetMessage = "لم يتم ربط الحملة بملف جدول بيانات (Google Sheet)";

    private readonly Mock<ICampaignRepository> _campaignRepo = new();
    private readonly Mock<IContactsImportService> _importService = new();

    private ImportContactsCommandHandler CreateHandler() => new(_campaignRepo.Object, _importService.Object);

    private static Campaign CreateCampaign(string title, string? spreadsheetId)
    {
        var campaign = new Campaign(Guid.NewGuid(), title, Guid.NewGuid(), Guid.NewGuid(), CampaignStatus.InProgress);

        if (spreadsheetId is not null)
            campaign.UpdateSpreadsheetSheetId(spreadsheetId);

        return campaign;
    }

    private void SetupActiveCampaigns(Guid? campaignId, params Campaign[] campaigns) =>
        _campaignRepo
            .Setup(r => r.GetActiveCampaignsAsync(campaignId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(campaigns.ToList());

    private void SetupImportResult(params SheetImportSummaryDto[] results) =>
        _importService
            .Setup(s => s.ImportAsync(It.IsAny<List<Campaign>>(), It.IsAny<ContactMatchMode>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(results.ToList());

    private void VerifyImportNeverCalled() =>
        _importService.Verify(
            s => s.ImportAsync(It.IsAny<List<Campaign>>(), It.IsAny<ContactMatchMode>(), It.IsAny<CancellationToken>()),
            Times.Never);

    [Fact]
    public async Task NoActiveCampaigns_WithCampaignId_ThrowsNotFound_AndDoesNotImport()
    {
        var campaignId = Guid.NewGuid();
        SetupActiveCampaigns(campaignId);

        await Assert.ThrowsAsync<NotFoundException>(() =>
            CreateHandler().Handle(new ImportContactsCommand(campaignId), CancellationToken.None));

        VerifyImportNeverCalled();
    }

    private static SheetImportSummaryDto Sheet(int imported, int failed, bool success = true) =>
        new(Guid.NewGuid(), "Sheet", success, null, imported + failed, imported, 0, 0, failed, [], []);

    [Fact]
    public async Task NoActiveCampaigns_WithoutCampaignId_ReturnsEmptyResult_AndDoesNotImport()
    {
        SetupActiveCampaigns(null);

        var result = await CreateHandler().Handle(new ImportContactsCommand(null), CancellationToken.None);

        Assert.Equal(0, result.TotalSheetsProcessed);
        Assert.Equal(0, result.TotalRows);
        Assert.Equal(0, result.ImportedCount);
        Assert.Equal(0, result.ImportedWithWarningsCount);
        Assert.Equal(0, result.DuplicateCount);
        Assert.Equal(0, result.FailedCount);
        Assert.Empty(result.SheetResults);
        Assert.Empty(result.CampaignErrors);
        VerifyImportNeverCalled();
    }

    [Fact]
    public async Task Handle_PassesRequestedCampaignIdAndToken_ToRepository()
    {
        using var cts = new CancellationTokenSource();
        var campaignId = Guid.NewGuid();
        _campaignRepo
            .Setup(r => r.GetActiveCampaignsAsync(campaignId, cts.Token))
            .ReturnsAsync(new List<Campaign> { CreateCampaign("A", "sheet-a") });
        SetupImportResult();

        await CreateHandler().Handle(new ImportContactsCommand(campaignId), cts.Token);

        _campaignRepo.Verify(r => r.GetActiveCampaignsAsync(campaignId, cts.Token), Times.Once);
    }

    [Fact]
    public async Task CampaignWithSpreadsheet_IsImported_UsingPhoneMatching()
    {
        var campaign = CreateCampaign("A", "sheet-a");
        SetupActiveCampaigns(null, campaign);
        SetupImportResult();

        await CreateHandler().Handle(new ImportContactsCommand(null), CancellationToken.None);

        _importService.Verify(s => s.ImportAsync(
            It.Is<List<Campaign>>(l => l.Count == 1 && l[0] == campaign),
            ContactMatchMode.Phone,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Handle_PassesCancellationToken_ToImportService()
    {
        using var cts = new CancellationTokenSource();
        _campaignRepo
            .Setup(r => r.GetActiveCampaignsAsync(null, cts.Token))
            .ReturnsAsync(new List<Campaign> { CreateCampaign("A", "sheet-a") });
        SetupImportResult();

        await CreateHandler().Handle(new ImportContactsCommand(null), cts.Token);

        _importService.Verify(s => s.ImportAsync(
            It.IsAny<List<Campaign>>(), It.IsAny<ContactMatchMode>(), cts.Token), Times.Once);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public async Task CampaignWithoutSpreadsheet_IsReportedAsError_AndNotImported(string? spreadsheetId)
    {
        var campaign = CreateCampaign("Campaign A", spreadsheetId);
        SetupActiveCampaigns(null, campaign);

        var result = await CreateHandler().Handle(new ImportContactsCommand(null), CancellationToken.None);

        var error = Assert.Single(result.CampaignErrors);
        Assert.Equal(campaign.Id, error.CampaignId);
        Assert.Equal("Campaign A", error.CampaignTitle);
        Assert.Equal(MissingSpreadsheetMessage, error.ErrorMessage);
        Assert.Equal(0, result.TotalSheetsProcessed);
        Assert.Empty(result.SheetResults);
        VerifyImportNeverCalled();
    }

    [Fact]
    public async Task MixedCampaigns_ImportOnlyThoseWithSpreadsheet_AndReportTheOthers()
    {
        var withSheet1 = CreateCampaign("A", "sheet-a");
        var withoutSheet = CreateCampaign("B", null);
        var withSheet2 = CreateCampaign("C", "sheet-c");
        var blankSheet = CreateCampaign("D", "  ");
        SetupActiveCampaigns(null, withSheet1, withoutSheet, withSheet2, blankSheet);
        SetupImportResult(Sheet(3, 1), Sheet(2, 0));

        var result = await CreateHandler().Handle(new ImportContactsCommand(null), CancellationToken.None);

        _importService.Verify(s => s.ImportAsync(
            It.Is<List<Campaign>>(l => l.Count == 2 && l[0] == withSheet1 && l[1] == withSheet2),
            ContactMatchMode.Phone,
            It.IsAny<CancellationToken>()), Times.Once);

        Assert.Equal(new[] { withoutSheet.Id, blankSheet.Id }, result.CampaignErrors.Select(e => e.CampaignId));
        Assert.All(result.CampaignErrors, e => Assert.Equal(MissingSpreadsheetMessage, e.ErrorMessage));
    }


    [Fact]
    public async Task Totals_AreSumOfSheetResults()
    {
        SetupActiveCampaigns(null, CreateCampaign("A", "sheet-a"));
        var sheets = new[] { Sheet(5, 1), Sheet(0, 4, success: false), Sheet(7, 0) };
        SetupImportResult(sheets);

        var result = await CreateHandler().Handle(new ImportContactsCommand(null), CancellationToken.None);

        Assert.Equal(3, result.TotalSheetsProcessed);
        Assert.Equal(17, result.TotalRows);
        Assert.Equal(12, result.ImportedCount);
        Assert.Equal(5, result.FailedCount);
        Assert.Equal(sheets, result.SheetResults);
        Assert.Empty(result.CampaignErrors);
    }

    [Fact]
    public async Task ImportReturnsNoSheets_ResultHasZeroTotals()
    {
        SetupActiveCampaigns(null, CreateCampaign("A", "sheet-a"));
        SetupImportResult();

        var result = await CreateHandler().Handle(new ImportContactsCommand(null), CancellationToken.None);

        Assert.Equal(0, result.TotalSheetsProcessed);
        Assert.Equal(0, result.TotalRows);
        Assert.Equal(0, result.ImportedCount);
        Assert.Equal(0, result.FailedCount);
        Assert.Empty(result.SheetResults);
    }

    [Fact]
    public async Task CampaignErrors_DoNotAffectSheetTotals()
    {
        SetupActiveCampaigns(null, CreateCampaign("A", "sheet-a"), CreateCampaign("B", null));
        SetupImportResult(Sheet(4, 2));

        var result = await CreateHandler().Handle(new ImportContactsCommand(null), CancellationToken.None);

        Assert.Single(result.CampaignErrors);
        Assert.Equal(1, result.TotalSheetsProcessed);
        Assert.Equal(6, result.TotalRows);
        Assert.Equal(4, result.ImportedCount);
        Assert.Equal(2, result.FailedCount);
    }
}
