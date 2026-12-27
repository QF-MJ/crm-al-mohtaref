using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Issues.Dtos;
using CRM.AlMohtaref.Application.Features.Issues.GetIssue;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Domain.Extensions;
using Moq;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues.GetIssue;

public class GetIssueQueryHandlerTests
{
    private readonly Mock<IIssueRepository> _issues = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly GetIssueQueryHandler _handler;

    private readonly Guid _issueId = Guid.NewGuid();
    private readonly Guid _callerId = Guid.NewGuid();
    private readonly Guid _creatorId = Guid.NewGuid();
    private readonly Guid _assigneeId = Guid.NewGuid();

    public GetIssueQueryHandlerTests()
    {
        _handler = new GetIssueQueryHandler(_issues.Object, _currentUser.Object);

        _currentUser.Setup(u => u.UserId).Returns(_callerId);
        _currentUser.Setup(u => u.Permissions).Returns([]);
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(false);
        _currentUser.Setup(u => u.IsDepartmentManager(IssueTestHelpers.CustomerService)).Returns(false);
    }

    // ---------- Helpers ----------

    private IssueDetailsDto Dto(Guid? createdBy = null, Guid? assignedTo = null) =>
        new(_issueId, "عنوان", "وصف", null,
            IssueStatus.Open.ToIssueStatusString(), IssueStatus.Open,
            IssueType.Course.ToIssueTypeString(), IssueType.Course,
            IssueEscalationLevel.None.ToIssueEscalationLevelString(),
            IssueEscalationLevel.None,
            null, null,
            createdBy ?? _creatorId, "المنشئ",
            assignedTo ?? _assigneeId, "المنفذ");



    private IssueDetailsDto GivenIssue(IssueDetailsDto dto, CancellationToken ct = default)
    {
        _issues.Setup(r => r.GetDetailAsync(_issueId, ct)).ReturnsAsync(dto);
        return dto;
    }

    private GetIssueQuery Query() => new(_issueId);

    // ================= Success & Authorization =================

    [Fact]
    public async Task Creator_GetsTheIssue()
    {
        var dto = GivenIssue(Dto(createdBy: _callerId));

        var result = await _handler.Handle(Query(), default);

        Assert.Same(dto, result);
    }

    [Fact]
    public async Task Assignee_GetsTheIssue()
    {
        var dto = GivenIssue(Dto(assignedTo: _callerId));

        var result = await _handler.Handle(Query(), default);

        Assert.Same(dto, result);
    }

    [Fact]
    public async Task AdministrationManager_GetsAnyIssue()
    {
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(true);
        var dto = GivenIssue(Dto());

        var result = await _handler.Handle(Query(), default);

        Assert.Same(dto, result);
    }

    [Fact]
    public async Task CustomerServiceManager_GetsAnyIssue()
    {
        _currentUser.Setup(u => u.IsDepartmentManager(IssueTestHelpers.CustomerService)).Returns(true);
        var dto = GivenIssue(Dto());

        var result = await _handler.Handle(Query(), default);

        Assert.Same(dto, result);
    }

    [Fact]
    public async Task IssueWithoutAssignee_IsStillVisibleToItsCreator()
    {
        var dto = GivenIssue(new IssueDetailsDto(
            _issueId, "عنوان", null, null,
            IssueStatus.Open.ToIssueStatusString(), IssueStatus.Open,
            IssueType.Course.ToIssueTypeString(), IssueType.Course,
            IssueEscalationLevel.None.ToIssueEscalationLevelString(),
            IssueEscalationLevel.None,
            null, null,
            _callerId, "المنشئ", null, null));


        var result = await _handler.Handle(Query(), default);

        Assert.Same(dto, result);
    }

    [Fact]
    public async Task PassesCancellationToken_ToRepository()
    {
        using var cts = new CancellationTokenSource();
        GivenIssue(Dto(createdBy: _callerId), cts.Token);

        await _handler.Handle(Query(), cts.Token);

        _issues.Verify(r => r.GetDetailAsync(_issueId, cts.Token), Times.Once);
    }

    // ================= Failure & Edge Cases =================

    [Fact]
    public async Task IssueNotFound_ThrowsNotFound_WithTheId()
    {
        _issues.Setup(r => r.GetDetailAsync(_issueId, It.IsAny<CancellationToken>())).ReturnsAsync((IssueDetailsDto?)null);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Query(), default));

        Assert.Contains(_issueId.ToString(), ex.Message);
    }

    [Fact]
    public async Task UnrelatedEmployee_ThrowsForbidden()
    {
        GivenIssue(Dto());

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Query(), default));
    }

    [Fact]
    public async Task UnrelatedUserWithNullPermissions_ThrowsForbidden_WithoutCheckingManagerRoles()
    {
        _currentUser.Setup(u => u.Permissions).Returns(value: (List<UserPermission>?)null);
        GivenIssue(Dto());

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Query(), default));

        _currentUser.Verify(u => u.IsAdministrationManager(), Times.Never);
    }

    [Fact]
    public async Task CreatorWithNullPermissions_StillGetsTheIssue()
    {
        _currentUser.Setup(u => u.Permissions).Returns(value: (List<UserPermission>?)null);
        var dto = GivenIssue(Dto(createdBy: _callerId));

        var result = await _handler.Handle(Query(), default);

        Assert.Same(dto, result);
    }
}
