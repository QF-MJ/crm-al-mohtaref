using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Campaigns;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Enums;
using Moq;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Campaigns.UpdateCampaign;


public class UpdateCampaignCommandHandlerTests
{
    private const string OldTitle = "عنوان قديم";

    private readonly Mock<ICampaignRepository> _campaigns = new();
    private readonly Mock<IUnitOfWork> _uow = new();
    private readonly List<string> _calls = new();

    private readonly Guid _campaignId = Guid.NewGuid();
    private readonly Guid _oldTrackId = Guid.NewGuid();
    private readonly Campaign _campaign;

    private readonly UpdateCampaignCommandHandler _handler;

    public UpdateCampaignCommandHandlerTests()
    {
        _campaign = new Campaign(_campaignId, OldTitle, _oldTrackId, Guid.NewGuid(), CampaignStatus.New,
            "وصف قديم", "https://old.example.com", 100m);

        _campaigns.Setup(r => r.GetByIdAsync(_campaignId, It.IsAny<CancellationToken>()))
                  .Callback(() => _calls.Add("get"))
                  .ReturnsAsync(_campaign);

        _campaigns.Setup(r => r.ExistsAsync(It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
                  .Callback(() => _calls.Add("exists"))
                  .ReturnsAsync(false);

        _campaigns.Setup(r => r.HasLeadsAsync(It.IsAny<List<Guid>>(), It.IsAny<CancellationToken>()))
                  .Callback(() => _calls.Add("hasLeads"))
                  .ReturnsAsync(false);

        _uow.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .Callback(() => _calls.Add("save"))
            .ReturnsAsync(1);

        _handler = new UpdateCampaignCommandHandler(_campaigns.Object, _uow.Object);
    }

    // ───────────── Helpers ─────────────

    private UpdateCampaignCommand Command(
        string title = "عنوان جديد",
        string description = "وصف جديد",
        CampaignStatus status = CampaignStatus.Approved,
        Guid? trackId = null,
        string spreadsheetId = "https://new.example.com",
        decimal budget = 250m,
        IEnumerable<Guid>? platformIds = null) =>
        new(_campaignId, title, description, status, trackId ?? Guid.NewGuid(), spreadsheetId, budget,
            platformIds?.ToList() ?? new List<Guid> { Guid.NewGuid() });

    private Guid AddExistingPlatform(Guid platformId)
    {
        var all = _campaign.PlatformCampaigns.Select(p => p.PlatformId).Append(platformId).ToList();
        _campaign.SynchronizePlatforms(all);

        var pc = _campaign.PlatformCampaigns.Single(p => p.PlatformId == platformId);
        var pcId = Guid.NewGuid();
        typeof(PlatformCampaign).GetProperty(nameof(PlatformCampaign.Id))!.SetValue(pc, pcId);
        return pcId;
    }

    private void GivenCampaignMissing() =>
        _campaigns.Setup(r => r.GetByIdAsync(_campaignId, It.IsAny<CancellationToken>()))
                  .Callback(() => _calls.Add("get"))
                  .ReturnsAsync((Campaign?)null);

    private void GivenTitleTaken() =>
        _campaigns.Setup(r => r.ExistsAsync(It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
                  .Callback(() => _calls.Add("exists"))
                  .ReturnsAsync(true);

    private void GivenPlatformsHaveLeads() =>
        _campaigns.Setup(r => r.HasLeadsAsync(It.IsAny<List<Guid>>(), It.IsAny<CancellationToken>()))
                  .Callback(() => _calls.Add("hasLeads"))
                  .ReturnsAsync(true);

    private void VerifyNeverSaved() =>
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);

    private HashSet<Guid> CurrentPlatformIds() =>
        _campaign.PlatformCampaigns.Select(p => p.PlatformId).ToHashSet();

 

    [Fact]
    public async Task CampaignNotFound_ThrowsNotFound_WithIdInMessage()
    {
        GivenCampaignMissing();

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Command(), default));

        Assert.Contains(_campaignId.ToString(), ex.Message);
        Assert.Equal(404, ex.StatusCode);
    }

    [Fact]
    public async Task CampaignNotFound_DoesNotCheckTitle_NorLeads_NorSave()
    {
        GivenCampaignMissing();

        await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Command(), default));

        _campaigns.Verify(r => r.ExistsAsync(It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        _campaigns.Verify(r => r.HasLeadsAsync(It.IsAny<List<Guid>>(), It.IsAny<CancellationToken>()), Times.Never);
        VerifyNeverSaved();
    }


    [Fact]
    public async Task TitleTakenByAnotherCampaign_ThrowsConflict()
    {
        GivenTitleTaken();

        var ex = await Assert.ThrowsAsync<ConflictException>(() => _handler.Handle(Command(), default));

        Assert.Equal(409, ex.StatusCode);
        Assert.False(string.IsNullOrWhiteSpace(ex.Message));
    }

    [Fact]
    public async Task TitleTaken_DoesNotModifyCampaign_NorSave()
    {
        var existing = AddExistingPlatform(Guid.NewGuid());
        GivenTitleTaken();

        await Assert.ThrowsAsync<ConflictException>(() =>
            _handler.Handle(Command(title: "عنوان مكرر", status: CampaignStatus.Cancelled), default));

        Assert.Equal(OldTitle, _campaign.Title);
        Assert.Equal(CampaignStatus.New, _campaign.CampaignStatus);
        Assert.Single(_campaign.PlatformCampaigns);
        Assert.NotEqual(Guid.Empty, existing);
        VerifyNeverSaved();
    }

    [Fact]
    public async Task TitleTaken_DoesNotCheckLeads()
    {
        AddExistingPlatform(Guid.NewGuid());
        GivenTitleTaken();

        await Assert.ThrowsAsync<ConflictException>(() => _handler.Handle(Command(), default));

        _campaigns.Verify(r => r.HasLeadsAsync(It.IsAny<List<Guid>>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task TitleCheck_ExcludesTheCampaignItself_AndUsesNewTitle()
    {
        await _handler.Handle(Command(title: "عنوان جديد"), default);

        _campaigns.Verify(r => r.ExistsAsync(_campaignId, "عنوان جديد", It.IsAny<CancellationToken>()), Times.Once);
    }


    [Fact]
    public async Task RemovingPlatformWithLeads_ThrowsConflict()
    {
        var keep = Guid.NewGuid();
        AddExistingPlatform(keep);
        AddExistingPlatform(Guid.NewGuid());
        GivenPlatformsHaveLeads();

        var ex = await Assert.ThrowsAsync<ConflictException>(() =>
            _handler.Handle(Command(platformIds: new[] { keep }), default));

        Assert.Equal(409, ex.StatusCode);
    }

    [Fact]
    public async Task RemovingPlatformWithLeads_DoesNotModifyCampaign_NorSave()
    {
        var keep = Guid.NewGuid();
        var remove = Guid.NewGuid();
        AddExistingPlatform(keep);
        AddExistingPlatform(remove);
        GivenPlatformsHaveLeads();

        await Assert.ThrowsAsync<ConflictException>(() =>
            _handler.Handle(Command(title: "عنوان جديد", platformIds: new[] { keep }), default));

        Assert.Equal(OldTitle, _campaign.Title);
        Assert.Equal(new HashSet<Guid> { keep, remove }, CurrentPlatformIds());
        VerifyNeverSaved();
    }

    [Fact]
    public async Task HasLeadsCheck_ReceivesOnlyTheRemovedPlatformCampaignIds()
    {
        var keep = Guid.NewGuid();
        AddExistingPlatform(keep);
        var removedPc = AddExistingPlatform(Guid.NewGuid());

        await _handler.Handle(Command(platformIds: new[] { keep }), default);

        _campaigns.Verify(r => r.HasLeadsAsync(
            It.Is<List<Guid>>(l => l.Count == 1 && l[0] == removedPc),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task RemovingPlatformWithoutLeads_IsAllowed()
    {
        var keep = Guid.NewGuid();
        AddExistingPlatform(keep);
        AddExistingPlatform(Guid.NewGuid());

        await _handler.Handle(Command(platformIds: new[] { keep }), default);

        Assert.Equal(new HashSet<Guid> { keep }, CurrentPlatformIds());
    }

    [Fact]
    public async Task NoPlatformRemoved_DoesNotQueryLeads()
    {
        var keep = Guid.NewGuid();
        AddExistingPlatform(keep);

        await _handler.Handle(Command(platformIds: new[] { keep, Guid.NewGuid() }), default);

        _campaigns.Verify(r => r.HasLeadsAsync(It.IsAny<List<Guid>>(), It.IsAny<CancellationToken>()), Times.Never);
    }


    [Fact]
    public async Task ValidUpdate_AppliesAllDetails()
    {
        var trackId = Guid.NewGuid();

        await _handler.Handle(Command(
            title: "عنوان جديد", description: "وصف جديد", status: CampaignStatus.InProgress,
            trackId: trackId, spreadsheetId: "https://new.example.com/x", budget: 777.5m), default);

        Assert.Equal("عنوان جديد", _campaign.Title);
        Assert.Equal("وصف جديد", _campaign.Description);
        Assert.Equal(CampaignStatus.InProgress, _campaign.CampaignStatus);
        Assert.Equal(trackId, _campaign.TrackId);
        Assert.Equal("https://new.example.com/x", _campaign.SpreadsheetId);
        Assert.Equal(777.5m, _campaign.Budget);
    }

    [Fact]
    public async Task ValidUpdate_SavesExactlyOnce()
    {
        await _handler.Handle(Command(), default);

        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Theory]
    [InlineData(CampaignStatus.New)]
    [InlineData(CampaignStatus.Approved)]
    [InlineData(CampaignStatus.InProgress)]
    [InlineData(CampaignStatus.Completed)]
    [InlineData(CampaignStatus.NeedsModification)]
    [InlineData(CampaignStatus.Cancelled)]
    [InlineData(CampaignStatus.Rejected)]
    public async Task ValidUpdate_AppliesRequestedStatus(CampaignStatus status)
    {
        await _handler.Handle(Command(status: status), default);

        Assert.Equal(status, _campaign.CampaignStatus);
    }

    [Fact]
    public async Task SamePlatforms_KeepsExistingPlatformCampaignsUntouched()
    {
        var a = Guid.NewGuid();
        var pcId = AddExistingPlatform(a);

        await _handler.Handle(Command(platformIds: new[] { a }), default);

        var pc = Assert.Single(_campaign.PlatformCampaigns);
        Assert.Equal(pcId, pc.Id);
    }

    [Fact]
    public async Task Platforms_AreSynchronized_AddAndRemove()
    {
        var a = Guid.NewGuid();
        var b = Guid.NewGuid();
        var c = Guid.NewGuid();
        AddExistingPlatform(a);
        AddExistingPlatform(b);

        await _handler.Handle(Command(platformIds: new[] { a, c }), default);

        Assert.Equal(new HashSet<Guid> { a, c }, CurrentPlatformIds());
    }

    [Fact]
    public async Task DuplicatePlatformIds_AreAddedOnce()
    {
        var a = Guid.NewGuid();

        await _handler.Handle(Command(platformIds: new[] { a, a, a }), default);

        Assert.Single(_campaign.PlatformCampaigns);
    }

    [Fact]
    public async Task NullPlatformIds_AreTreatedAsEmpty_AndRemoveExistingOnes()
    {
        AddExistingPlatform(Guid.NewGuid());
        var command = new UpdateCampaignCommand(_campaignId, "t", "d", CampaignStatus.New,
            Guid.NewGuid(), "https://example.com", 1m, null!);

        await _handler.Handle(command, default);

        Assert.Empty(_campaign.PlatformCampaigns);
    }


    [Fact]
    public async Task Order_Get_Exists_Save_WhenNothingRemoved()
    {
        await _handler.Handle(Command(), default);

        Assert.Equal(new[] { "get", "exists", "save" }, _calls);
    }

    [Fact]
    public async Task Order_Get_Exists_HasLeads_Save_WhenPlatformRemoved()
    {
        AddExistingPlatform(Guid.NewGuid());

        await _handler.Handle(Command(platformIds: new[] { Guid.NewGuid() }), default);

        Assert.Equal(new[] { "get", "exists", "hasLeads", "save" }, _calls);
    }

    // ───────────── CancellationToken ─────────────

    [Fact]
    public async Task PassesCancellationToken_ToExistsAndHasLeads()
    {
        using var cts = new CancellationTokenSource();
        AddExistingPlatform(Guid.NewGuid());

        await _handler.Handle(Command(title: "عنوان جديد", platformIds: new[] { Guid.NewGuid() }), cts.Token);

        _campaigns.Verify(r => r.ExistsAsync(_campaignId, "عنوان جديد", cts.Token), Times.Once);
        _campaigns.Verify(r => r.HasLeadsAsync(It.IsAny<List<Guid>>(), cts.Token), Times.Once);
    }

    [Fact]
    public async Task PassesCancellationToken_ToGetByIdAndSave()
    {
        using var cts = new CancellationTokenSource();

        await _handler.Handle(Command(), cts.Token);

        _campaigns.Verify(r => r.GetByIdAsync(_campaignId, cts.Token), Times.Once);
        _uow.Verify(u => u.SaveChangesAsync(cts.Token), Times.Once);
    }


    [Fact]
    public async Task GetByIdException_Propagates_AndDoesNotSave()
    {
        _campaigns.Setup(r => r.GetByIdAsync(_campaignId, It.IsAny<CancellationToken>()))
                  .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Command(), default));

        VerifyNeverSaved();
    }

    [Fact]
    public async Task ExistsException_Propagates_AndDoesNotSave()
    {
        _campaigns.Setup(r => r.ExistsAsync(It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
                  .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Command(), default));

        VerifyNeverSaved();
    }

    [Fact]
    public async Task HasLeadsException_Propagates_AndDoesNotSave()
    {
        AddExistingPlatform(Guid.NewGuid());
        _campaigns.Setup(r => r.HasLeadsAsync(It.IsAny<List<Guid>>(), It.IsAny<CancellationToken>()))
                  .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _handler.Handle(Command(platformIds: new[] { Guid.NewGuid() }), default));

        VerifyNeverSaved();
    }

    [Fact]
    public async Task SaveException_Propagates()
    {
        _uow.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Command(), default));
    }
}
