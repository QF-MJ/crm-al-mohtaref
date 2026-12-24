using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Issues.Dtos;
using CRM.AlMohtaref.Application.Features.Issues.GetIssues;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Enums;
using Moq;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues.GetIssues;

public class GetIssuesQueryHandlerTests
{
    private readonly Mock<IIssueRepository> _issues = new();
    private readonly Mock<IUserRepository> _users = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly GetIssuesQueryHandler _handler;

    private readonly Guid _callerId = Guid.NewGuid();
    private readonly Guid _otherUserId = Guid.NewGuid();
    private readonly IssuesPageDto _page = new(null!, new List<IssueDto>());

    public GetIssuesQueryHandlerTests()
    {
        _handler = new GetIssuesQueryHandler(_issues.Object, _users.Object, _currentUser.Object);

        _currentUser.Setup(u => u.UserId).Returns(_callerId);
        _currentUser.Setup(u => u.Permissions).Returns([]);
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(false);
        _currentUser.Setup(u => u.IsDepartmentManager(IssueTestHelpers.CustomerService)).Returns(false);

        _users.Setup(u => u.ExistsAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>())).ReturnsAsync(true);
        _issues.Setup(r => r.SearchAsync(It.IsAny<GetIssuesQuery>(), It.IsAny<CancellationToken>())).ReturnsAsync(_page);
    }

    // ---------- Helpers ----------

    private void VerifyNoSearch() =>
        _issues.Verify(r => r.SearchAsync(It.IsAny<GetIssuesQuery>(), It.IsAny<CancellationToken>()), Times.Never);

    // ================= Success & Authorization =================

    [Fact]
    public async Task AdministrationManager_CanSearchWithoutFilters()
    {
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(true);

        var result = await _handler.Handle(new GetIssuesQuery(), default);

        Assert.Same(_page, result);
    }

    [Fact]
    public async Task CustomerServiceManager_CanSearchWithoutFilters()
    {
        _currentUser.Setup(u => u.IsDepartmentManager(IssueTestHelpers.CustomerService)).Returns(true);

        var result = await _handler.Handle(new GetIssuesQuery(), default);

        Assert.Same(_page, result);
    }

    [Fact]
    public async Task Manager_CanSearchIssuesOfAnotherUser()
    {
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(true);

        var result = await _handler.Handle(new GetIssuesQuery(AssignedToUserId: _otherUserId), default);

        Assert.Same(_page, result);
    }

    [Fact]
    public async Task Employee_CanSearchOwnAssignedIssues()
    {
        var result = await _handler.Handle(new GetIssuesQuery(AssignedToUserId: _callerId), default);

        Assert.Same(_page, result);
    }

    [Fact]
    public async Task Employee_CanSearchOwnCreatedIssues()
    {
        var result = await _handler.Handle(new GetIssuesQuery(CreatedByUserId: _callerId), default);

        Assert.Same(_page, result);
    }

    [Fact]
    public async Task PassesTheSameQuery_ToRepository()
    {
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(true);
        var query = new GetIssuesQuery(Title: "مشكلة", IssueStatus: IssueStatus.Open, PageNumber: 3);

        await _handler.Handle(query, default);

        _issues.Verify(r => r.SearchAsync(query, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task PassesCancellationToken_ToAllRepositoryCalls()
    {
        using var cts = new CancellationTokenSource();
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(true);
        var query = new GetIssuesQuery(AssignedToUserId: _otherUserId);

        await _handler.Handle(query, cts.Token);

        _users.Verify(u => u.ExistsAsync(_otherUserId, cts.Token), Times.Once);
        _issues.Verify(r => r.SearchAsync(query, cts.Token), Times.Once);
    }

    [Fact]
    public async Task NoAssignedFilter_DoesNotCheckUserExistence()
    {
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(true);

        await _handler.Handle(new GetIssuesQuery(CreatedByUserId: _otherUserId), default);

        _users.Verify(u => u.ExistsAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    // ================= Failure & Edge Cases =================

    [Fact]
    public async Task EmployeeWithoutFilters_ThrowsForbidden_AndDoesNotSearch()
    {
        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(new GetIssuesQuery(), default));

        VerifyNoSearch();
    }

    [Fact]
    public async Task EmployeeFiltersByAnotherAssignee_ThrowsForbidden()
    {
        await Assert.ThrowsAsync<ForbiddenException>(
            () => _handler.Handle(new GetIssuesQuery(AssignedToUserId: _otherUserId), default));

        VerifyNoSearch();
    }

    [Fact]
    public async Task EmployeeFiltersByAnotherCreator_ThrowsForbidden()
    {
        await Assert.ThrowsAsync<ForbiddenException>(
            () => _handler.Handle(new GetIssuesQuery(CreatedByUserId: _otherUserId), default));

        VerifyNoSearch();
    }

    [Fact]
    public async Task AssignedUserDoesNotExist_ThrowsNotFound_WithTheId()
    {
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(true);
        _users.Setup(u => u.ExistsAsync(_otherUserId, It.IsAny<CancellationToken>())).ReturnsAsync(false);

        var ex = await Assert.ThrowsAsync<NotFoundException>(
            () => _handler.Handle(new GetIssuesQuery(AssignedToUserId: _otherUserId), default));

        Assert.Contains(_otherUserId.ToString(), ex.Message);
        VerifyNoSearch();
    }

    [Fact]
    public async Task NoCurrentUserId_WithoutFilters_ThrowsForbidden()
    {
        _currentUser.Setup(u => u.UserId).Returns((Guid?)null);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(new GetIssuesQuery(), default));
    }

    [Fact]
    public async Task SearchThrows_Propagates()
    {
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(true);
        _issues.Setup(r => r.SearchAsync(It.IsAny<GetIssuesQuery>(), It.IsAny<CancellationToken>()))
               .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(new GetIssuesQuery(), default));
    }

    // Expected to FAIL today: the user-existence check runs before the authorization check, so a caller without
    // permission gets NotFound for unknown ids and Forbidden for known ones (lets anyone probe which user ids exist).
    [Fact]
    public async Task UnauthorizedEmployee_AskingForNonExistingUser_ThrowsForbidden_NotNotFound()
    {
        _users.Setup(u => u.ExistsAsync(_otherUserId, It.IsAny<CancellationToken>())).ReturnsAsync(false);

        await Assert.ThrowsAsync<ForbiddenException>(
            () => _handler.Handle(new GetIssuesQuery(AssignedToUserId: _otherUserId), default));
    }
}
