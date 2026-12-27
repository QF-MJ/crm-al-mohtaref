using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Issues.UpdateIssueResolutionNote;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using Moq;
using static CRM.AlMohtaref.Application.Interfaces.Repositories.IIssueRepository;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues.UpdateIssueResolutionNote;

public class UpdateIssueResolutionNoteCommandHandlerTests
{
    private readonly Mock<IIssueRepository> _issues = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly Mock<IUnitOfWork> _uow = new();
    private readonly UpdateIssueResolutionNoteCommandHandler _handler;

    private readonly Guid _callerId = Guid.NewGuid();
    private readonly Guid _otherUserId = Guid.NewGuid();

    public UpdateIssueResolutionNoteCommandHandlerTests()
    {
        _handler = new UpdateIssueResolutionNoteCommandHandler(_issues.Object, _currentUser.Object, _uow.Object);

        _currentUser.Setup(u => u.UserId).Returns(_callerId);
        _currentUser.Setup(u => u.Permissions).Returns([]);
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(false);
        _currentUser.Setup(u => u.IsDepartmentManager(IssueTestHelpers.CustomerService)).Returns(false);
    }

    // ---------- Helpers ----------

    private IssueWithAssignee GivenIssue(Guid createdBy, IssueStatus status = IssueStatus.Resolved, Guid? assignedTo = null,
        string? note = null, CancellationToken ct = default)
    {
        var issue = IssueTestHelpers.NewIssue(createdBy, status, note);
        var withAssignee = IssueTestHelpers.WithAssignee(issue, assignedTo);
        _issues.Setup(r => r.GetByIdAsync(issue.Id, ct)).ReturnsAsync(withAssignee);
        return withAssignee;
    }

    private static UpdateIssueResolutionNoteCommand Cmd(IssueWithAssignee w, string? note = "تم الحل") => new(w.Issue.Id, note);

    private void VerifyNothingSaved() =>
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);

    // ================= Success & Authorization =================

    [Fact]
    public async Task Creator_OnResolvedIssue_SavesNote_AndSavesOnce()
    {
        var w = GivenIssue(_callerId);

        await _handler.Handle(Cmd(w, "تم الحل"), default);

        Assert.Equal("تم الحل", w.Issue.ResolutionNote);
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Note_IsTrimmed()
    {
        var w = GivenIssue(_callerId);

        await _handler.Handle(Cmd(w, "  تم الحل  "), default);

        Assert.Equal("تم الحل", w.Issue.ResolutionNote);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public async Task BlankNote_ClearsExistingNote(string? note)
    {
        var w = GivenIssue(_callerId, note: "ملاحظة قديمة");

        await _handler.Handle(Cmd(w, note), default);

        Assert.Null(w.Issue.ResolutionNote);
    }

    [Fact]
    public async Task Note_ReplacesPreviousNote()
    {
        var w = GivenIssue(_callerId, note: "قديمة");

        await _handler.Handle(Cmd(w, "جديدة"), default);

        Assert.Equal("جديدة", w.Issue.ResolutionNote);
    }

    [Fact]
    public async Task AdministrationManager_CanUpdateNoteOfOtherUsersIssue()
    {
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(true);
        var w = GivenIssue(_otherUserId);

        await _handler.Handle(Cmd(w), default);

        Assert.Equal("تم الحل", w.Issue.ResolutionNote);
    }

    [Fact]
    public async Task CustomerServiceManager_CanUpdateNoteOfOtherUsersIssue()
    {
        _currentUser.Setup(u => u.IsDepartmentManager(IssueTestHelpers.CustomerService)).Returns(true);
        var w = GivenIssue(_otherUserId);

        await _handler.Handle(Cmd(w), default);

        Assert.Equal("تم الحل", w.Issue.ResolutionNote);
    }

    [Fact]
    public async Task PassesCancellationToken_ToRepositoryAndSave()
    {
        using var cts = new CancellationTokenSource();
        var w = GivenIssue(_callerId, ct: cts.Token);

        await _handler.Handle(Cmd(w), cts.Token);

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
            () => _handler.Handle(new UpdateIssueResolutionNoteCommand(id, "x"), default));

        Assert.Contains(id.ToString(), ex.Message);
        VerifyNothingSaved();
    }

    [Theory]
    [InlineData(IssueStatus.Open)]
    [InlineData(IssueStatus.Closed)]
    public async Task IssueNotResolved_ThrowsBadRequest_AndDoesNotChangeNote(IssueStatus status)
    {
        var w = GivenIssue(_callerId, status, note: "قديمة");

        await Assert.ThrowsAsync<BadRequestException>(() => _handler.Handle(Cmd(w, "جديدة"), default));

        Assert.Equal("قديمة", w.Issue.ResolutionNote);
        VerifyNothingSaved();
    }

    [Fact]
    public async Task UnrelatedEmployee_OnResolvedIssue_ThrowsForbidden_AndDoesNotChangeNoteOrSave()
    {
        var w = GivenIssue(_otherUserId, note: "قديمة");

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(w, "جديدة"), default));

        Assert.Equal("قديمة", w.Issue.ResolutionNote);
        VerifyNothingSaved();
    }

    [Fact]
    public async Task UnrelatedUserWithNullPermissions_ThrowsForbidden_WithoutCheckingManagerRoles()
    {
        _currentUser.Setup(u => u.Permissions).Returns(value: (List<UserPermission>?)null);
        var w = GivenIssue(_otherUserId);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(w), default));

        _currentUser.Verify(u => u.IsAdministrationManager(), Times.Never);
    }

    [Fact]
    public async Task SaveThrows_Propagates()
    {
        var w = GivenIssue(_callerId);
        _uow.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Cmd(w), default));
    }

    [Fact]
    public async Task UnrelatedEmployee_OnOpenIssue_ThrowsForbidden_NotBadRequest()
    {
        var w = GivenIssue(_otherUserId, IssueStatus.Open);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(w), default));
    }

    [Fact]
    public async Task Assignee_OnResolvedIssue_CanWriteNote()
    {
        var w = GivenIssue(_otherUserId, IssueStatus.Resolved, assignedTo: _callerId);

        await _handler.Handle(Cmd(w, "تم الحل"), default);

        Assert.Equal("تم الحل", w.Issue.ResolutionNote);
    }
}
