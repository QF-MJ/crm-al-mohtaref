using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Tasks.Dtos;
using CRM.AlMohtaref.Application.Features.Tasks.GetTasks;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Users;
using Moq;
using System.Linq.Expressions;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Tasks.GetTasks;

public class GetTasksQueryHandlerTests
{
    private readonly Mock<ITaskRepository> _tasks = new();
    private readonly Mock<IUserRepository> _users = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly GetTasksQueryHandler _handler;
    private readonly Mock<ILookupRepository> _lookup = new();

    private readonly Guid _targetUserId = Guid.NewGuid();
    private readonly Guid _callerId = Guid.NewGuid();

    public GetTasksQueryHandlerTests()
    {
        _handler = new GetTasksQueryHandler(_tasks.Object, _users.Object, _currentUser.Object, _lookup.Object);
        _currentUser.SetupGet(c => c.UserId).Returns(_callerId);
        _currentUser.Setup(c => c.IsAdministrationManager()).Returns(false);
        GivenCallerPermissions("المبيعات");
    }

    private GetTasksQuery Query() => new(_targetUserId);

    private GetTasksQuery OwnQuery() => new(_callerId);

    private void GivenUserExists(Guid userId, bool exists, CancellationToken ct = default) =>
        _users.Setup(r => r.ExistsAsync(userId, ct)).ReturnsAsync(exists);

    private void GivenCallerIsAdministrationManager(bool value = true) =>
        _currentUser.Setup(c => c.IsAdministrationManager()).Returns(value);

    private void GivenCallerPermissions(params string[] departments) =>
        _currentUser.SetupGet(c => c.Permissions)
            .Returns(departments.Select(d => new UserPermission(d, "مدير")).ToList());

    private void GivenCallerPermissionsAreNull() =>
        _currentUser.SetupGet(c => c.Permissions).Returns((List<UserPermission>?)null);


    private void GivenCallerManagesUser(Guid userId, bool value, CancellationToken ct = default)
    {
        var permissions = _currentUser.Object.Permissions;
        _users.Setup(r => r.IsManagerOfUserAsync(userId, permissions, ct)).ReturnsAsync(value);
    }

    private void VerifyManagerOfUserChecked(Guid userId, Times times)
    {
        var permissions = _currentUser.Object.Permissions;
        _users.Verify(r => r.IsManagerOfUserAsync(userId, permissions, It.IsAny<CancellationToken>()), times);
    }

    private void VerifyNoManagerOfUserCheck()
    {
        var permissions = _currentUser.Object.Permissions;
        _users.Verify(r => r.IsManagerOfUserAsync(It.IsAny<Guid>(), permissions, It.IsAny<CancellationToken>()), Times.Never);
    }

    private void VerifyAdministrationManagerNotChecked() =>
        _currentUser.Verify(c => c.IsAdministrationManager(), Times.Never);

    private void VerifyNothingSearched() =>
        _tasks.Verify(r => r.SearchAsync(It.IsAny<GetTasksQuery>(), It.IsAny<CancellationToken>()), Times.Never);

    private TasksPageDto GivenRepositoryReturns(GetTasksQuery query, CancellationToken ct = default)
    {
        var page = new TasksPageDto(null!, null, new List<TaskDto>());
        _tasks.Setup(r => r.SearchAsync(query, ct)).ReturnsAsync(page);
        return page;
    }

    [Fact]
    public async System.Threading.Tasks.Task UserNotFound_ThrowsNotFound()
    {
        GivenUserExists(_targetUserId, false);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Query(), default));

        Assert.Contains(_targetUserId.ToString(), ex.Message);
    }

    [Fact]
    public async System.Threading.Tasks.Task UserNotFound_DoesNotSearchTasks_NorCheckPermissions()
    {
        GivenUserExists(_targetUserId, false);

        await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Query(), default));

        VerifyNothingSearched();
        VerifyAdministrationManagerNotChecked();
        VerifyNoManagerOfUserCheck();
    }

    [Fact]
    public async System.Threading.Tasks.Task ChecksExistenceOfTargetUser_NotCaller()
    {
        var query = Query();
        GivenUserExists(_targetUserId, true);
        GivenCallerManagesUser(_targetUserId, true);
        GivenRepositoryReturns(query);

        await _handler.Handle(query, default);

        _users.Verify(r => r.ExistsAsync(_targetUserId, It.IsAny<CancellationToken>()), Times.Once);
        _users.Verify(r => r.ExistsAsync(_callerId, It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async System.Threading.Tasks.Task Owner_ReturnsRepositoryResult()
    {
        var query = OwnQuery();
        GivenUserExists(_callerId, true);
        var expected = GivenRepositoryReturns(query);

        var result = await _handler.Handle(query, default);

        Assert.Same(expected, result);
    }

    [Fact]
    public async System.Threading.Tasks.Task Owner_DoesNotCheckAdministrationManager_NorQueryUsers()
    {
        var query = OwnQuery();
        GivenUserExists(_callerId, true);
        GivenRepositoryReturns(query);

        await _handler.Handle(query, default);

        VerifyAdministrationManagerNotChecked();
        VerifyNoManagerOfUserCheck();
    }

    [Fact]
    public async System.Threading.Tasks.Task Owner_PermissionsNull_ReturnsRepositoryResult()
    {
        var query = OwnQuery();
        GivenUserExists(_callerId, true);
        GivenCallerPermissionsAreNull();
        var expected = GivenRepositoryReturns(query);

        var result = await _handler.Handle(query, default);

        Assert.Same(expected, result);
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_PermissionsNull_ThrowsForbidden()
    {
        GivenUserExists(_targetUserId, true);
        GivenCallerPermissionsAreNull();

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Query(), default));
    }


    [Fact]
    public async System.Threading.Tasks.Task NotOwner_PermissionsNull_DoesNotCheckAdministrationManager_NorQueryUsers_NorSearch()
    {
        GivenUserExists(_targetUserId, true);
        GivenCallerPermissionsAreNull();

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Query(), default));

        VerifyAdministrationManagerNotChecked();
        VerifyNoManagerOfUserCheck();
        VerifyNothingSearched();
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_AdministrationManager_ReturnsRepositoryResult()
    {
        var query = Query();
        GivenUserExists(_targetUserId, true);
        GivenCallerIsAdministrationManager();
        var expected = GivenRepositoryReturns(query);

        var result = await _handler.Handle(query, default);

        Assert.Same(expected, result);
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_AdministrationManager_DoesNotQueryUsers()
    {
        var query = Query();
        GivenUserExists(_targetUserId, true);
        GivenCallerIsAdministrationManager();
        GivenRepositoryReturns(query);

        await _handler.Handle(query, default);

        VerifyNoManagerOfUserCheck();
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_NotAdministrationManager_ManagerOfTargetUser_ReturnsRepositoryResult()
    {
        var query = Query();
        GivenUserExists(_targetUserId, true);
        GivenCallerManagesUser(_targetUserId, true);
        var expected = GivenRepositoryReturns(query);

        var result = await _handler.Handle(query, default);

        Assert.Same(expected, result);
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_NotAdministrationManager_NotManagerOfTargetUser_ThrowsForbidden()
    {
        GivenUserExists(_targetUserId, true);
        GivenCallerManagesUser(_targetUserId, false);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Query(), default));
    }


    [Fact]
    public async System.Threading.Tasks.Task NotOwner_NotManagerOfTargetUser_DoesNotSearchTasks()
    {
        GivenUserExists(_targetUserId, true);
        GivenCallerManagesUser(_targetUserId, false);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Query(), default));

        VerifyNothingSearched();
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_ChecksAdministrationManager_Once()
    {
        var query = Query();
        GivenUserExists(_targetUserId, true);
        GivenCallerManagesUser(_targetUserId, true);
        GivenRepositoryReturns(query);

        await _handler.Handle(query, default);

        _currentUser.Verify(c => c.IsAdministrationManager(), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_ChecksTargetUser_NotCaller()
    {
        var query = Query();
        GivenUserExists(_targetUserId, true);
        GivenCallerManagesUser(_targetUserId, true);
        GivenRepositoryReturns(query);

        await _handler.Handle(query, default);

        VerifyManagerOfUserChecked(_targetUserId, Times.Once());
        VerifyManagerOfUserChecked(_callerId, Times.Never());
    }

    [Fact]
    public async System.Threading.Tasks.Task PassesSameQueryToRepository()
    {
        var query = Query() with { Title = "title", GroupBySubTask = true };
        GivenUserExists(_targetUserId, true);
        GivenCallerManagesUser(_targetUserId, true);
        GivenRepositoryReturns(query);

        await _handler.Handle(query, default);

        _tasks.Verify(r => r.SearchAsync(
            It.Is<GetTasksQuery>(q => ReferenceEquals(q, query)),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task PassesCancellationToken_ToAllRepositories()
    {
        using var cts = new CancellationTokenSource();
        var query = Query();
        GivenUserExists(_targetUserId, true, cts.Token);
        GivenCallerManagesUser(_targetUserId, true, cts.Token);
        var expected = GivenRepositoryReturns(query, cts.Token);

        var result = await _handler.Handle(query, cts.Token);

        Assert.Same(expected, result);
    }

    [Fact]
    public async System.Threading.Tasks.Task ExistsException_Propagates_AndDoesNotSearch()
    {
        _users.Setup(r => r.ExistsAsync(_targetUserId, It.IsAny<CancellationToken>()))
              .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Query(), default));

        VerifyNothingSearched();
    }

    [Fact]
    public async System.Threading.Tasks.Task ManagerCheckException_Propagates_AndDoesNotSearch()
    {
        GivenUserExists(_targetUserId, true);
        var permissions = _currentUser.Object.Permissions;
        _users.Setup(r => r.IsManagerOfUserAsync(_targetUserId, permissions, It.IsAny<CancellationToken>()))
              .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Query(), default));

        VerifyNothingSearched();
    }

    [Fact]
    public async System.Threading.Tasks.Task SearchException_Propagates()
    {
        var query = OwnQuery();
        GivenUserExists(_callerId, true);
        _tasks.Setup(r => r.SearchAsync(query, It.IsAny<CancellationToken>()))
              .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(query, default));
    }
}