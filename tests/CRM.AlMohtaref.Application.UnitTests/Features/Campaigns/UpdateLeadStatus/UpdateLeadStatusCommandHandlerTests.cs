using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Campaigns.UpdateLeadStatus;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Enums;
using Moq;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Campaigns.UpdateLeadStatus;

public class UpdateLeadStatusCommandHandlerTests
{
    private const string SalesDepartment = "المبيعات";

    private readonly Mock<ICampaignLeadRepository> _leads = new();
    private readonly Mock<ITaskRepository> _tasks = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly UpdateLeadStatusCommandHandler _handler;

    private readonly Guid _leadId = Guid.NewGuid();
    private readonly Guid _userId = Guid.NewGuid();

    public UpdateLeadStatusCommandHandlerTests()
    {
        _handler = new UpdateLeadStatusCommandHandler(_leads.Object, _tasks.Object, _currentUser.Object);

        _currentUser.Setup(c => c.UserId).Returns(_userId);
        _currentUser.Setup(c => c.IsAdministrationManager()).Returns(false);
        _currentUser.Setup(c => c.IsDepartmentManager(It.IsAny<string>())).Returns(false);
    }

    // ───────────── Helpers ─────────────

    private UpdateLeadStatusCommand Command(LeadStatus status = LeadStatus.Contacting) => new(_leadId, status);

    private void GivenLeadExists(bool exists, CancellationToken ct = default) =>
        _leads.Setup(r => r.ExistsAsync(_leadId, ct)).ReturnsAsync(exists);

    private void GivenAdministrationManager() =>
        _currentUser.Setup(c => c.IsAdministrationManager()).Returns(true);

    private void GivenSalesManager() =>
        _currentUser.Setup(c => c.IsDepartmentManager(SalesDepartment)).Returns(true);

    private void GivenAssigned(bool assigned, CancellationToken ct = default) =>
        _tasks.Setup(r => r.IsLeadAssignedToUserAsync(_userId, _leadId, ct)).ReturnsAsync(assigned);

    private void VerifyNothingUpdated() =>
        _leads.Verify(r => r.UpdateStatusAsync(It.IsAny<Guid>(), It.IsAny<LeadStatus>(), It.IsAny<CancellationToken>()),
            Times.Never);

    public static IEnumerable<object[]> AllLeadStatuses() =>
        Enum.GetValues<LeadStatus>().Select(s => new object[] { s });


    [Fact]
    public async System.Threading.Tasks.Task LeadNotFound_ThrowsNotFound_WithIdInMessage()
    {
        GivenAdministrationManager();
        GivenLeadExists(false);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Command(), default));

        Assert.Contains(_leadId.ToString(), ex.Message);
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_DoesNotCheckExistence_NorUpdate()
    {
        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Command(), default));

        _leads.Verify(r => r.ExistsAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        VerifyNothingUpdated();
    }


    [Fact]
    public async System.Threading.Tasks.Task NotManagerAndNotAssigned_ThrowsForbidden_WithIdInMessage()
    {
        GivenLeadExists(true);
        GivenAssigned(false);

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Command(), default));

        Assert.Contains(_leadId.ToString(), ex.Message);
    }

    [Fact]
    public async System.Threading.Tasks.Task NotManagerAndNotAssigned_DoesNotUpdate()
    {
        GivenLeadExists(true);
        GivenAssigned(false);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Command(), default));

        VerifyNothingUpdated();
    }

    [Fact]
    public async System.Threading.Tasks.Task AdministrationManager_CanUpdate_WithoutTaskLookup()
    {
        GivenLeadExists(true);
        GivenAdministrationManager();

        await _handler.Handle(Command(LeadStatus.Confirmed), default);

        _leads.Verify(r => r.UpdateStatusAsync(_leadId, LeadStatus.Confirmed, It.IsAny<CancellationToken>()), Times.Once);
        _tasks.Verify(r => r.IsLeadAssignedToUserAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async System.Threading.Tasks.Task SalesManager_CanUpdate_WithoutTaskLookup()
    {
        GivenLeadExists(true);
        GivenSalesManager();

        await _handler.Handle(Command(LeadStatus.Responded), default);

        _leads.Verify(r => r.UpdateStatusAsync(_leadId, LeadStatus.Responded, It.IsAny<CancellationToken>()), Times.Once);
        _tasks.Verify(r => r.IsLeadAssignedToUserAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async System.Threading.Tasks.Task ManagerOfAnotherDepartment_IsNotTreatedAsOwner()
    {
        GivenLeadExists(true);
        _currentUser.Setup(c => c.IsDepartmentManager("الموارد البشرية")).Returns(true);
        GivenAssigned(false);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Command(), default));

        VerifyNothingUpdated();
    }

    [Fact]
    public async System.Threading.Tasks.Task AssignedEmployee_CanUpdate()
    {
        GivenLeadExists(true);
        GivenAssigned(true);

        await _handler.Handle(Command(LeadStatus.FollowingUp), default);

        _leads.Verify(r => r.UpdateStatusAsync(_leadId, LeadStatus.FollowingUp, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task AssignedLookup_UsesCurrentUserId_AndLeadId()
    {
        GivenLeadExists(true);
        GivenAssigned(true);

        await _handler.Handle(Command(), default);

        _tasks.Verify(r => r.IsLeadAssignedToUserAsync(_userId, _leadId, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task AssignedToAnotherUser_IsNotOwner()
    {
        GivenLeadExists(true);
        _tasks.Setup(r => r.IsLeadAssignedToUserAsync(Guid.NewGuid(), _leadId, It.IsAny<CancellationToken>()))
              .ReturnsAsync(true);
        GivenAssigned(false);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Command(), default));
    }

    [Fact]
    public async System.Threading.Tasks.Task NoCurrentUserId_ThrowsForbidden_NotInvalidOperation()
    {
        GivenLeadExists(true);
        _currentUser.Setup(c => c.UserId).Returns((Guid?)null);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Command(), default));

        VerifyNothingUpdated();
    }


    [Theory]
    [MemberData(nameof(AllLeadStatuses))]
    public async System.Threading.Tasks.Task Authorized_PassesRequestedStatusUnchanged(LeadStatus status)
    {
        GivenLeadExists(true);
        GivenAdministrationManager();

        await _handler.Handle(Command(status), default);

        _leads.Verify(r => r.UpdateStatusAsync(_leadId, status, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task Authorized_UpdatesExactlyOnce()
    {
        GivenLeadExists(true);
        GivenAdministrationManager();

        await _handler.Handle(Command(), default);

        _leads.Verify(r => r.UpdateStatusAsync(It.IsAny<Guid>(), It.IsAny<LeadStatus>(), It.IsAny<CancellationToken>()),
            Times.Once);
    }


    [Fact]
    public async System.Threading.Tasks.Task Ownership_ThenChecksExistence_ThenUpdates()
    {
        var calls = new List<string>();
        _tasks.Setup(r => r.IsLeadAssignedToUserAsync(_userId, _leadId, It.IsAny<CancellationToken>()))
              .Callback(() => calls.Add("ownership"))
              .ReturnsAsync(true);
        _leads.Setup(r => r.ExistsAsync(_leadId, It.IsAny<CancellationToken>()))
              .Callback(() => calls.Add("exists"))
              .ReturnsAsync(true);
        _leads.Setup(r => r.UpdateStatusAsync(_leadId, It.IsAny<LeadStatus>(), It.IsAny<CancellationToken>()))
              .Callback(() => calls.Add("update"))
              .Returns(System.Threading.Tasks.Task.CompletedTask);

        await _handler.Handle(Command(), default);

        Assert.Equal(new[] { "ownership", "exists", "update" }, calls);
    }

    [Fact]
    public async System.Threading.Tasks.Task PassesCancellationToken_ToEveryRepositoryCall()
    {
        using var cts = new CancellationTokenSource();
        GivenLeadExists(true, cts.Token);
        GivenAssigned(true, cts.Token);

        await _handler.Handle(Command(LeadStatus.Assigned), cts.Token);

        _leads.Verify(r => r.ExistsAsync(_leadId, cts.Token), Times.Once);
        _tasks.Verify(r => r.IsLeadAssignedToUserAsync(_userId, _leadId, cts.Token), Times.Once);
        _leads.Verify(r => r.UpdateStatusAsync(_leadId, LeadStatus.Assigned, cts.Token), Times.Once);
    }


    [Fact]
    public async System.Threading.Tasks.Task IsOwnerAsync_AdministrationManager_ReturnsTrue()
    {
        GivenAdministrationManager();

        Assert.True(await _handler.IsOwnerAsync(_leadId));
    }

    [Fact]
    public async System.Threading.Tasks.Task IsOwnerAsync_SalesManager_ReturnsTrue()
    {
        GivenSalesManager();

        Assert.True(await _handler.IsOwnerAsync(_leadId));
    }

    [Fact]
    public async System.Threading.Tasks.Task IsOwnerAsync_Assigned_ReturnsTrue()
    {
        GivenAssigned(true);

        Assert.True(await _handler.IsOwnerAsync(_leadId));
    }

    [Fact]
    public async System.Threading.Tasks.Task IsOwnerAsync_NoneOfThem_ReturnsFalse()
    {
        GivenAssigned(false);

        Assert.False(await _handler.IsOwnerAsync(_leadId));
    }


    [Fact]
    public async System.Threading.Tasks.Task ExistsException_Propagates_AndDoesNotUpdate()
    {
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(true);
        _leads.Setup(r => r.ExistsAsync(_leadId, It.IsAny<CancellationToken>()))
              .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Command(), default));

        VerifyNothingUpdated();
    }

    [Fact]
    public async System.Threading.Tasks.Task OwnershipLookupException_Propagates_AndDoesNotUpdate()
    {
        GivenLeadExists(true);
        _tasks.Setup(r => r.IsLeadAssignedToUserAsync(_userId, _leadId, It.IsAny<CancellationToken>()))
              .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Command(), default));

        VerifyNothingUpdated();
    }

    [Fact]
    public async System.Threading.Tasks.Task UpdateException_Propagates()
    {
        GivenLeadExists(true);
        GivenAdministrationManager();
        _leads.Setup(r => r.UpdateStatusAsync(_leadId, It.IsAny<LeadStatus>(), It.IsAny<CancellationToken>()))
              .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Command(), default));
    }
}
