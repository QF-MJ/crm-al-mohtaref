using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Issues.UpdateIssue;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using Moq;
using static CRM.AlMohtaref.Application.Interfaces.Repositories.IIssueRepository;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues.UpdateIssue;

public class UpdateIssueCommandHandlerTests
{
    private readonly Mock<IIssueRepository> _issues = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly Mock<IUnitOfWork> _uow = new();
    private readonly UpdateIssueCommandHandler _handler;

    private readonly Guid _callerId = Guid.NewGuid();
    private readonly Guid _otherUserId = Guid.NewGuid();

    public UpdateIssueCommandHandlerTests()
    {
        _handler = new UpdateIssueCommandHandler(_issues.Object, _currentUser.Object, _uow.Object);

        _currentUser.Setup(u => u.UserId).Returns(_callerId);
        _currentUser.Setup(u => u.Permissions).Returns([]);
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(false);
        _currentUser.Setup(u => u.IsDepartmentManager(IssueTestHelpers.CustomerService)).Returns(false);
    }

    // ---------- Helpers ----------

    private IssueWithAssignee GivenIssue(Guid createdBy, Guid? assignedTo = null, IssueStatus status = IssueStatus.Open,
        CancellationToken ct = default)
    {
        var issue = IssueTestHelpers.NewIssue(createdBy, status);
        var withAssignee = IssueTestHelpers.WithAssignee(issue, assignedTo);
        _issues.Setup(r => r.GetByIdAsync(issue.Id, ct)).ReturnsAsync(withAssignee);
        return withAssignee;
    }

    private static UpdateIssueCommand Cmd(Guid id, string title = "عنوان جديد", string? description = "وصف جديد") =>
        new(id, title, description);

    private void VerifyNothingSaved() =>
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);

    // ================= Success & Authorization =================

    [Fact]
    public async Task Creator_UpdatesTitleAndDescription_AndSavesOnce()
    {
        var withAssignee = GivenIssue(_callerId);

        await _handler.Handle(Cmd(withAssignee.Issue.Id), default);

        Assert.Equal("عنوان جديد", withAssignee.Issue.Title);
        Assert.Equal("وصف جديد", withAssignee.Issue.Description);
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task NullDescription_ClearsTheDescription()
    {
        var withAssignee = GivenIssue(_callerId);

        await _handler.Handle(Cmd(withAssignee.Issue.Id, description: null), default);

        Assert.Null(withAssignee.Issue.Description);
    }

    [Fact]
    public async Task Update_DoesNotTouchStatus_NorResolutionNote_NorCreator()
    {
        var withAssignee = GivenIssue(_callerId, status: IssueStatus.Resolved);
        withAssignee.Issue.UpdateResolutionNote("تم الحل");

        await _handler.Handle(Cmd(withAssignee.Issue.Id), default);

        Assert.Equal(IssueStatus.Resolved, withAssignee.Issue.IssueStatus);
        Assert.Equal("تم الحل", withAssignee.Issue.ResolutionNote);
        Assert.Equal(_callerId, withAssignee.Issue.CreatedByUserId);
    }

    [Fact]
    public async Task AdministrationManager_CanUpdateOtherUsersIssue()
    {
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(true);
        var withAssignee = GivenIssue(_otherUserId);

        await _handler.Handle(Cmd(withAssignee.Issue.Id), default);

        Assert.Equal("عنوان جديد", withAssignee.Issue.Title);
    }

    [Fact]
    public async Task CustomerServiceManager_CanUpdateOtherUsersIssue()
    {
        _currentUser.Setup(u => u.IsDepartmentManager(IssueTestHelpers.CustomerService)).Returns(true);
        var withAssignee = GivenIssue(_otherUserId);

        await _handler.Handle(Cmd(withAssignee.Issue.Id), default);

        Assert.Equal("عنوان جديد", withAssignee.Issue.Title);
    }

    [Fact]
    public async Task CreatorWithNullPermissions_CanStillUpdate()
    {
        _currentUser.Setup(u => u.Permissions).Returns(value: (List<UserPermission>?)null);
        var withAssignee = GivenIssue(_callerId);

        await _handler.Handle(Cmd(withAssignee.Issue.Id), default);

        Assert.Equal("عنوان جديد", withAssignee.Issue.Title);
    }

    [Fact]
    public async Task PassesCancellationToken_ToRepositoryAndSave()
    {
        using var cts = new CancellationTokenSource();
        var withAssignee = GivenIssue(_callerId, ct: cts.Token);

        await _handler.Handle(Cmd(withAssignee.Issue.Id), cts.Token);

        _issues.Verify(r => r.GetByIdAsync(withAssignee.Issue.Id, cts.Token), Times.Once);
        _uow.Verify(u => u.SaveChangesAsync(cts.Token), Times.Once);
    }

    // ================= Failure & Edge Cases =================

    [Fact]
    public async Task IssueNotFound_ThrowsNotFound_AndDoesNotSave()
    {
        var id = Guid.NewGuid();
        _issues.Setup(r => r.GetByIdAsync(id, It.IsAny<CancellationToken>())).ReturnsAsync((IssueWithAssignee?)null);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Cmd(id), default));

        Assert.Contains(id.ToString(), ex.Message);
        VerifyNothingSaved();
    }

    [Fact]
    public async Task NonCreatorEmployee_ThrowsForbidden_AndDoesNotModifyOrSave()
    {
        var withAssignee = GivenIssue(_otherUserId);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(withAssignee.Issue.Id), default));

        Assert.Equal("عنوان", withAssignee.Issue.Title);
        Assert.Equal("وصف", withAssignee.Issue.Description);
        VerifyNothingSaved();
    }

    [Fact]
    public async Task Assignee_CannotEditTheContent()
    {
        var withAssignee = GivenIssue(_otherUserId, assignedTo: _callerId);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(withAssignee.Issue.Id), default));

        VerifyNothingSaved();
    }

    [Fact]
    public async Task NonCreatorWithNullPermissions_ThrowsForbidden_WithoutCheckingManagerRoles()
    {
        _currentUser.Setup(u => u.Permissions).Returns(value: (List<UserPermission>?)null);
        var withAssignee = GivenIssue(_otherUserId);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(withAssignee.Issue.Id), default));

        _currentUser.Verify(u => u.IsAdministrationManager(), Times.Never);
    }

    [Fact]
    public async Task SaveThrows_Propagates()
    {
        var withAssignee = GivenIssue(_callerId);
        _uow.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Cmd(withAssignee.Issue.Id), default));
    }
}
