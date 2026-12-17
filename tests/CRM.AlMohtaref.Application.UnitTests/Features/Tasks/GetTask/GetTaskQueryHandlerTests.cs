using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Tasks.Dtos;
using CRM.AlMohtaref.Application.Features.Tasks.GetTask;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Users;
using Moq;
using System.Linq.Expressions;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Tasks.GetTask;

public class GetTaskQueryHandlerTests
{
    private readonly Mock<ITaskRepository> _tasks = new();
    private readonly Mock<IUserRepository> _users = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly GetTaskQueryHandler _handler;

    private readonly Guid _taskId = Guid.NewGuid();
    private readonly Guid _assignedId = Guid.NewGuid();
    private readonly Guid _creatorId = Guid.NewGuid();
    private readonly Guid _callerId = Guid.NewGuid();

    public GetTaskQueryHandlerTests()
    {
        _handler = new GetTaskQueryHandler(_tasks.Object, _users.Object, _currentUser.Object);
        _currentUser.SetupGet(c => c.UserId).Returns(_callerId);
        _currentUser.Setup(c => c.IsAdministrationManager()).Returns(false);
        GivenCallerPermissions("المبيعات");
    }


    private GetTaskQuery Query() => new(_taskId);

    private TaskDetailsDto GivenTask(Guid assignedToUserId, Guid? createdByUserId = null, CancellationToken ct = default)
    {
        var dto = new TaskDetailsDto(
            Id: _taskId,
            Title: "title",
            Description: null,
            TypeName: "Normal",
            StatusName: "Pending",
            StartTime: new DateTime(2026, 11, 24),
            EndTime: new DateTime(2026, 11, 25),
            CreatedByUser: new TaskUserDto(createdByUserId ?? _creatorId, "creator"),
            AssignedToUser: new TaskUserDto(assignedToUserId, "assignee"));

        _tasks.Setup(r => r.GetDetailAsync(_taskId, ct)).ReturnsAsync(dto);
        return dto;
    }

    private void GivenNoTask(CancellationToken ct = default) =>
        _tasks.Setup(r => r.GetDetailAsync(_taskId, ct)).ReturnsAsync((TaskDetailsDto?)null!);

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

    [Fact]
    public async System.Threading.Tasks.Task TaskNotFound_ThrowsNotFound()
    {
        GivenNoTask();

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Query(), default));

        Assert.Contains(_taskId.ToString(), ex.Message);
    }

    [Fact]
    public async System.Threading.Tasks.Task TaskNotFound_DoesNotCheckPermissions()
    {
        GivenNoTask();

        await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Query(), default));

        VerifyAdministrationManagerNotChecked();
        VerifyNoManagerOfUserCheck();
    }

    [Fact]
    public async System.Threading.Tasks.Task LoadsTaskByQueryId()
    {
        GivenTask(_callerId);

        await _handler.Handle(Query(), default);

        _tasks.Verify(r => r.GetDetailAsync(_taskId, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task Assigned_ReturnsRepositoryResult()
    {
        var expected = GivenTask(_callerId);

        var result = await _handler.Handle(Query(), default);

        Assert.Same(expected, result);
    }

    [Fact]
    public async System.Threading.Tasks.Task Assigned_DoesNotCheckAdministrationManager_NorQueryUsers()
    {
        GivenTask(_callerId);

        await _handler.Handle(Query(), default);

        VerifyAdministrationManagerNotChecked();
        VerifyNoManagerOfUserCheck();
    }

    [Fact]
    public async System.Threading.Tasks.Task Assigned_PermissionsNull_ReturnsRepositoryResult()
    {
        var expected = GivenTask(_callerId);
        GivenCallerPermissionsAreNull();

        var result = await _handler.Handle(Query(), default);

        Assert.Same(expected, result);
    }

    [Fact]
    public async System.Threading.Tasks.Task Creator_ReturnsRepositoryResult()
    {
        var expected = GivenTask(_assignedId, _callerId);

        var result = await _handler.Handle(Query(), default);

        Assert.Same(expected, result);
    }

    [Fact]
    public async System.Threading.Tasks.Task Creator_DoesNotCheckAdministrationManager_NorQueryUsers()
    {
        GivenTask(_assignedId, _callerId);

        await _handler.Handle(Query(), default);

        VerifyAdministrationManagerNotChecked();
        VerifyNoManagerOfUserCheck();
    }

    [Fact]
    public async System.Threading.Tasks.Task Creator_PermissionsNull_ReturnsRepositoryResult()
    {
        var expected = GivenTask(_assignedId, _callerId);
        GivenCallerPermissionsAreNull();

        var result = await _handler.Handle(Query(), default);

        Assert.Same(expected, result);
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_PermissionsNull_ThrowsForbidden()
    {
        GivenTask(_assignedId);
        GivenCallerPermissionsAreNull();

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Query(), default));

        Assert.Contains(_assignedId.ToString(), ex.Message);
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_PermissionsNull_DoesNotCheckAdministrationManager_NorQueryUsers()
    {
        GivenTask(_assignedId);
        GivenCallerPermissionsAreNull();

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Query(), default));

        VerifyAdministrationManagerNotChecked();
        VerifyNoManagerOfUserCheck();
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_AdministrationManager_ReturnsRepositoryResult()
    {
        var expected = GivenTask(_assignedId);
        GivenCallerIsAdministrationManager();

        var result = await _handler.Handle(Query(), default);

        Assert.Same(expected, result);
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_AdministrationManager_DoesNotQueryUsers()
    {
        GivenTask(_assignedId);
        GivenCallerIsAdministrationManager();

        await _handler.Handle(Query(), default);

        VerifyNoManagerOfUserCheck();
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_NotAdministrationManager_ManagerOfAssignedUser_ReturnsRepositoryResult()
    {
        var expected = GivenTask(_assignedId);
        GivenCallerManagesUser(_assignedId, true);

        var result = await _handler.Handle(Query(), default);

        Assert.Same(expected, result);
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_NotAdministrationManager_NotManagerOfAssignedUser_ThrowsForbidden()
    {
        GivenTask(_assignedId);
        GivenCallerManagesUser(_assignedId, false);

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Query(), default));

        Assert.Contains(_assignedId.ToString(), ex.Message);
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_ChecksAdministrationManager_Once()
    {
        GivenTask(_assignedId);
        GivenCallerManagesUser(_assignedId, true);

        await _handler.Handle(Query(), default);

        _currentUser.Verify(c => c.IsAdministrationManager(), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task NotOwner_ChecksAssignedUser_NotCreator_NotCaller()
    {
        GivenTask(_assignedId);
        GivenCallerManagesUser(_assignedId, true);

        await _handler.Handle(Query(), default);

        VerifyManagerOfUserChecked(_assignedId, Times.Once());
        VerifyManagerOfUserChecked(_creatorId, Times.Never());
        VerifyManagerOfUserChecked(_callerId, Times.Never());
    }

    [Fact]
    public async System.Threading.Tasks.Task PassesCancellationToken_ToBothRepositories()
    {
        using var cts = new CancellationTokenSource();
        var expected = GivenTask(_assignedId, ct: cts.Token);
        GivenCallerManagesUser(_assignedId, true, cts.Token);

        var result = await _handler.Handle(Query(), cts.Token);

        Assert.Same(expected, result);
    }

    [Fact]
    public async System.Threading.Tasks.Task TaskRepositoryException_Propagates()
    {
        _tasks.Setup(r => r.GetDetailAsync(_taskId, It.IsAny<CancellationToken>()))
              .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Query(), default));
    }

    [Fact]
    public async System.Threading.Tasks.Task UserRepositoryException_Propagates()
    {
        GivenTask(_assignedId);
        var permissions = _currentUser.Object.Permissions;
        _users.Setup(r => r.IsManagerOfUserAsync(_assignedId, permissions, It.IsAny<CancellationToken>()))
              .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Query(), default));
    }
}