using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Issues.UpdateIssueStatus;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using Moq;
using static CRM.AlMohtaref.Application.Interfaces.Repositories.IIssueRepository;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues.UpdateIssueStatus;

public class UpdateIssueStatusCommandHandlerTests
{
    private readonly Mock<IIssueRepository> _issues = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly Mock<IUnitOfWork> _uow = new();
    private readonly UpdateIssueStatusCommandHandler _handler;

    private readonly Guid _callerId = Guid.NewGuid();
    private readonly Guid _otherUserId = Guid.NewGuid();

    public UpdateIssueStatusCommandHandlerTests()
    {
        _handler = new UpdateIssueStatusCommandHandler(_issues.Object, _currentUser.Object, _uow.Object);

        _currentUser.Setup(u => u.UserId).Returns(_callerId);
        _currentUser.Setup(u => u.Permissions).Returns([]);
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(false);
        _currentUser.Setup(u => u.IsDepartmentManager(IssueTestHelpers.CustomerService)).Returns(false);
    }

    // ---------- Helpers ----------

    private IssueWithAssignee GivenIssue(Guid createdBy, Guid? assignedTo = null, IssueStatus status = IssueStatus.Open,
        string? note = null, CancellationToken ct = default)
    {
        var issue = IssueTestHelpers.NewIssue(createdBy, status, note);
        var withAssignee = IssueTestHelpers.WithAssignee(issue, assignedTo);
        _issues.Setup(r => r.GetByIdAsync(issue.Id, ct)).ReturnsAsync(withAssignee);
        return withAssignee;
    }

    private static UpdateIssueStatusCommand Cmd(IssueWithAssignee w, IssueStatus status) => new(w.Issue.Id, status);

    private void VerifyNothingSaved() =>
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);

    public static IEnumerable<object[]> AllStatuses() =>
        Enum.GetValues<IssueStatus>().Select(s => new object[] { s });

    // ================= Success & Authorization =================

    [Theory]
    [MemberData(nameof(AllStatuses))]
    public async Task Creator_CanSetAnyStatus_OnResolvedIssueWithNote(IssueStatus status)
    {
        var w = GivenIssue(_callerId, status: IssueStatus.Resolved, note: "تم الحل");

        await _handler.Handle(Cmd(w, status), default);

        Assert.Equal(status, w.Issue.IssueStatus);
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Assignee_CanChangeStatus()
    {
        var w = GivenIssue(_otherUserId, assignedTo: _callerId);

        await _handler.Handle(Cmd(w, IssueStatus.Resolved), default);

        Assert.Equal(IssueStatus.Resolved, w.Issue.IssueStatus);
    }

    [Fact]
    public async Task AdministrationManager_CanChangeStatusOfOtherUsersIssue()
    {
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(true);
        var w = GivenIssue(_otherUserId, assignedTo: Guid.NewGuid());

        await _handler.Handle(Cmd(w, IssueStatus.Resolved), default);

        Assert.Equal(IssueStatus.Resolved, w.Issue.IssueStatus);
    }

    [Fact]
    public async Task CustomerServiceManager_CanChangeStatusOfOtherUsersIssue()
    {
        _currentUser.Setup(u => u.IsDepartmentManager(IssueTestHelpers.CustomerService)).Returns(true);
        var w = GivenIssue(_otherUserId, assignedTo: Guid.NewGuid());

        await _handler.Handle(Cmd(w, IssueStatus.Resolved), default);

        Assert.Equal(IssueStatus.Resolved, w.Issue.IssueStatus);
    }

    [Fact]
    public async Task Resolve_DoesNotRequireResolutionNote()
    {
        var w = GivenIssue(_callerId);

        await _handler.Handle(Cmd(w, IssueStatus.Resolved), default);

        Assert.Equal(IssueStatus.Resolved, w.Issue.IssueStatus);
    }

    [Fact]
    public async Task CloseResolvedIssue_WithResolutionNote_Closes()
    {
        var w = GivenIssue(_callerId, status: IssueStatus.Resolved, note: "تم الحل");

        await _handler.Handle(Cmd(w, IssueStatus.Closed), default);

        Assert.Equal(IssueStatus.Closed, w.Issue.IssueStatus);
    }

    [Fact]
    public async Task PassesCancellationToken_ToRepositoryAndSave()
    {
        using var cts = new CancellationTokenSource();
        var w = GivenIssue(_callerId, ct: cts.Token);

        await _handler.Handle(Cmd(w, IssueStatus.Resolved), cts.Token);

        _issues.Verify(r => r.GetByIdAsync(w.Issue.Id, cts.Token), Times.Once);
        _uow.Verify(u => u.SaveChangesAsync(cts.Token), Times.Once);
    }

    // ================= Failure & Edge Cases =================

    [Fact]
    public async Task IssueNotFound_ThrowsNotFound_AndDoesNotSave()
    {
        var id = Guid.NewGuid();
        _issues.Setup(r => r.GetByIdAsync(id, It.IsAny<CancellationToken>())).ReturnsAsync((IssueWithAssignee?)null);

        var ex = await Assert.ThrowsAsync<NotFoundException>(
            () => _handler.Handle(new UpdateIssueStatusCommand(id, IssueStatus.Resolved), default));

        Assert.Contains(id.ToString(), ex.Message);
        VerifyNothingSaved();
    }

    [Fact]
    public async Task UnrelatedEmployee_ThrowsForbidden_AndDoesNotChangeStatusOrSave()
    {
        var w = GivenIssue(_otherUserId, assignedTo: Guid.NewGuid());

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(w, IssueStatus.Resolved), default));

        Assert.Equal(IssueStatus.Open, w.Issue.IssueStatus);
        VerifyNothingSaved();
    }

    [Fact]
    public async Task UnrelatedUserWithNullPermissions_ThrowsForbidden_WithoutCheckingManagerRoles()
    {
        _currentUser.Setup(u => u.Permissions).Returns(value: (List<UserPermission>?)null);
        var w = GivenIssue(_otherUserId, assignedTo: Guid.NewGuid());

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(w, IssueStatus.Resolved), default));

        _currentUser.Verify(u => u.IsAdministrationManager(), Times.Never);
    }

    [Fact]
    public async Task CloseWithoutResolutionNote_ThrowsBadRequest_AndKeepsStatus()
    {
        var w = GivenIssue(_callerId, status: IssueStatus.Resolved);

        await Assert.ThrowsAsync<BadRequestException>(() => _handler.Handle(Cmd(w, IssueStatus.Closed), default));

        Assert.Equal(IssueStatus.Resolved, w.Issue.IssueStatus);
        VerifyNothingSaved();
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task CloseWithBlankResolutionNote_ThrowsBadRequest(string note)
    {
        var w = GivenIssue(_callerId, status: IssueStatus.Resolved, note: note);

        await Assert.ThrowsAsync<BadRequestException>(() => _handler.Handle(Cmd(w, IssueStatus.Closed), default));
    }

    [Fact]
    public async Task AuthorizationIsCheckedBefore_ResolutionNoteRequirement()
    {
        var w = GivenIssue(_otherUserId, status: IssueStatus.Resolved);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(w, IssueStatus.Closed), default));
    }

    [Fact]
    public async Task SaveThrows_Propagates()
    {
        var w = GivenIssue(_callerId);
        _uow.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Cmd(w, IssueStatus.Resolved), default));
    }


    [Fact]
    public async Task CloseIssueThatIsNotResolved_ThrowsBadRequest()
    {
        var w = GivenIssue(_callerId, status: IssueStatus.Open, note: "ملاحظة قديمة");

        await Assert.ThrowsAsync<BadRequestException>(() => _handler.Handle(Cmd(w, IssueStatus.Closed), default));
    }
}
