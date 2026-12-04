using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Campaigns;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Enums;
using Moq;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Campaigns.UpdateCampaignStatus;


public class UpdateCampaignStatusCommandHandlerTests
{
    private readonly Mock<ICampaignRepository> _campaigns = new();
    private readonly UpdateCampaignStatusCommandHandler _handler;

    private readonly Guid _id = Guid.NewGuid();

    public UpdateCampaignStatusCommandHandlerTests()
    {
        _handler = new UpdateCampaignStatusCommandHandler(_campaigns.Object);
    }

    private UpdateCampaignStatusCommand Command(CampaignStatus status = CampaignStatus.Approved) => new(_id, status);

    private void GivenExists(bool exists) =>
        _campaigns.Setup(r => r.ExistsAsync(_id, It.IsAny<CancellationToken>())).ReturnsAsync(exists);

    private void VerifyNothingUpdated() =>
        _campaigns.Verify(r => r.UpdateStatusAsync(It.IsAny<Guid>(), It.IsAny<CampaignStatus>(), It.IsAny<CancellationToken>()),
            Times.Never);

    public static IEnumerable<object[]> AllStatuses() =>
        Enum.GetValues<CampaignStatus>().Select(s => new object[] { s });


    [Fact]
    public async Task CampaignNotFound_ThrowsNotFound()
    {
        GivenExists(false);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Command(), default));

        Assert.Equal(404, ex.StatusCode);
        Assert.False(string.IsNullOrWhiteSpace(ex.Message));
    }

    [Fact]
    public async Task CampaignNotFound_DoesNotUpdate()
    {
        GivenExists(false);

        await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Command(), default));

        VerifyNothingUpdated();
    }


    [Fact]
    public async Task ExistingCampaign_UpdatesStatus_Once()
    {
        GivenExists(true);

        await _handler.Handle(Command(CampaignStatus.InProgress), default);

        _campaigns.Verify(r => r.UpdateStatusAsync(_id, CampaignStatus.InProgress, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Theory]
    [MemberData(nameof(AllStatuses))]
    public async Task ExistingCampaign_PassesRequestedStatusUnchanged(CampaignStatus status)
    {
        GivenExists(true);

        await _handler.Handle(Command(status), default);

        _campaigns.Verify(r => r.UpdateStatusAsync(_id, status, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ChecksExistence_ThenUpdates()
    {
        var calls = new List<string>();
        _campaigns.Setup(r => r.ExistsAsync(_id, It.IsAny<CancellationToken>()))
                  .Callback(() => calls.Add("exists"))
                  .ReturnsAsync(true);
        _campaigns.Setup(r => r.UpdateStatusAsync(_id, It.IsAny<CampaignStatus>(), It.IsAny<CancellationToken>()))
                  .Callback(() => calls.Add("update"))
                  .ReturnsAsync(1);


        await _handler.Handle(Command(), default);

        Assert.Equal(new[] { "exists", "update" }, calls);
    }

    [Fact]
    public async Task PassesCancellationToken_ToEveryRepositoryCall()
    {
        using var cts = new CancellationTokenSource();
        GivenExists(true);

        await _handler.Handle(Command(), cts.Token);

        _campaigns.Verify(r => r.ExistsAsync(_id, cts.Token), Times.Once);
        _campaigns.Verify(r => r.UpdateStatusAsync(_id, It.IsAny<CampaignStatus>(), cts.Token), Times.Once);
    }

    [Fact]
    public async Task ExistsException_Propagates_AndDoesNotUpdate()
    {
        _campaigns.Setup(r => r.ExistsAsync(_id, It.IsAny<CancellationToken>()))
                  .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Command(), default));

        VerifyNothingUpdated();
    }

    [Fact]
    public async Task UpdateException_Propagates()
    {
        GivenExists(true);
        _campaigns.Setup(r => r.UpdateStatusAsync(_id, It.IsAny<CampaignStatus>(), It.IsAny<CancellationToken>()))
                  .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Command(), default));
    }

}
