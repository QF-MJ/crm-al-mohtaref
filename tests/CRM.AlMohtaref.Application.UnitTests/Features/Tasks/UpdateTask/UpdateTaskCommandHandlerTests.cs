using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Tasks.UpdateTask;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Users;
using Moq;
using System.Linq.Expressions;
using System.Reflection;
using System.Runtime.CompilerServices;
using TaskEntity = CRM.AlMohtaref.Domain.Entities.Tasks.Task;
using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;
using TaskType = CRM.AlMohtaref.Domain.Enums.TaskType;
using UserEntity = CRM.AlMohtaref.Domain.Entities.Users.User;
using UserPermissionEntity = CRM.AlMohtaref.Domain.Entities.Users.UserPermission;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Tasks.UpdateTask;

public class UpdateTaskCommandHandlerTests
{
    private const string Sales = "المبيعات";
    private const string Marketing = "مدير";

    private readonly Mock<ITaskRepository> _tasks = new();
    private readonly Mock<IUserRepository> _users = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();
    private readonly UpdateTaskCommandHandler _handler;

    private readonly Guid _taskId = Guid.NewGuid();
    private readonly Guid _callerId = Guid.NewGuid();
    private readonly Guid _creatorId = Guid.NewGuid();
    private readonly Guid _oldAssigneeId = Guid.NewGuid();
    private readonly Guid _newAssigneeId = Guid.NewGuid();

    private static readonly DateTime OldStart = new(2026, 1, 1);
    private static readonly DateTime OldEnd = new(2026, 1, 2);
    private static readonly DateTime NewStart = new(2026, 11, 24);
    private static readonly DateTime NewEnd = new(2026, 11, 30);

    public UpdateTaskCommandHandlerTests()
    {
        _handler = new UpdateTaskCommandHandler(_tasks.Object, _users.Object, _currentUser.Object, _unitOfWork.Object);
        _currentUser.SetupGet(c => c.UserId).Returns(_callerId);
        _currentUser.Setup(c => c.IsAdministrationManager()).Returns(false);
        _currentUser.Setup(c => c.IsManagerInAnyDepartment(It.IsAny<IEnumerable<PermissionDto>>())).Returns(false);
        GivenCallerPermissions(Sales);
    }

    private UpdateTaskCommand Command() => new(
        TaskId: _taskId,
        Title: "New title",
        Description: "New description",
        Status: TaskStatus.InProgress,
        StartTime: NewStart,
        EndTime: NewEnd,
        AssignedToUserId: _oldAssigneeId);

    private UpdateTaskCommand ReassignCommand() => Command() with { AssignedToUserId = _newAssigneeId };

    private static UserEntity BuildUser(Guid id, params string[] departments)
    {
        var user = (UserEntity)Activator.CreateInstance(typeof(UserEntity), nonPublic: true)!;
        SetMember(user, nameof(UserEntity.Id), id);

        var departmentType = typeof(UserPermissionEntity).GetProperty("Department")!.PropertyType;

        foreach (var name in departments)
        {
            var department = RuntimeHelpers.GetUninitializedObject(departmentType);
            SetMember(department, "Name", name);

            var permission = (UserPermissionEntity)RuntimeHelpers.GetUninitializedObject(typeof(UserPermissionEntity));
            SetMember(permission, "Department", department);

            user.UserPermissions.Add(permission);
        }

        return user;
    }

    private static void SetMember(object target, string name, object value)
    {
        const BindingFlags flags = BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.DeclaredOnly;

        for (var type = target.GetType(); type is not null; type = type.BaseType)
        {
            var property = type.GetProperty(name, flags);
            if (property is null)
                continue;

            if (property.SetMethod is not null)
            {
                property.SetValue(target, value);
                return;
            }

            var field = type.GetField($"<{name}>k__BackingField", flags);
            if (field is not null)
            {
                field.SetValue(target, value);
                return;
            }
        }

        throw new InvalidOperationException($"Cannot set '{name}' on {target.GetType().Name}");
    }

    private TaskEntity Task(
        Guid createdBy,
        TaskType type = TaskType.Normal,
        Guid? assignedTo = null,
        string[]? assigneeDepartments = null)
    {
        var assigneeId = assignedTo ?? _oldAssigneeId;

        return new TaskEntity
        {
            Id = _taskId,
            Title = "Old title",
            Description = "Old description",
            TaskType = type,
            TaskStatus = TaskStatus.Pending,
            StartTime = OldStart,
            EndTime = OldEnd,
            CreatedByUserId = createdBy,
            AssignedToUserId = assigneeId,
            AssignedToUser = assigneeDepartments is null ? null! : BuildUser(assigneeId, assigneeDepartments)
        };
    }

    private void GivenTask(TaskEntity? task) =>
        _tasks.Setup(r => r.GetByIdAsync(_taskId, It.IsAny<CancellationToken>())).ReturnsAsync(task);

    private void GivenCallerIsAdministrationManager(bool value = true) =>
        _currentUser.Setup(c => c.IsAdministrationManager()).Returns(value);

    private void GivenCallerManagesDepartments(string[] departments, List<List<PermissionDto>>? received = null) =>
        _currentUser
            .Setup(c => c.IsManagerInAnyDepartment(It.IsAny<IEnumerable<PermissionDto>>()))
            .Returns<IEnumerable<PermissionDto>>(p =>
            {
                var list = p.ToList();
                received?.Add(list);
                return list.Any(x => departments.Contains(x.DepartmentName));
            });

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

    private void VerifyNoDepartmentManagerCheck() =>
        _currentUser.Verify(c => c.IsManagerInAnyDepartment(It.IsAny<IEnumerable<PermissionDto>>()), Times.Never);

    private void VerifyAdministrationManagerNotChecked() =>
        _currentUser.Verify(c => c.IsAdministrationManager(), Times.Never);

    private void VerifyNothingSaved() =>
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);

    private void VerifySavedOnce() =>
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);

    private void AssertUntouched(TaskEntity task)
    {
        Assert.Equal("Old title", task.Title);
        Assert.Equal("Old description", task.Description);
        Assert.Equal(TaskStatus.Pending, task.TaskStatus);
        Assert.Equal(OldStart, task.StartTime);
        Assert.Equal(OldEnd, task.EndTime);
        Assert.Equal(_oldAssigneeId, task.AssignedToUserId);
    }

    [Fact]
    public async System.Threading.Tasks.Task TaskNotFound_ThrowsNotFound()
    {
        GivenTask(null);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Command(), default));

        Assert.Contains(_taskId.ToString(), ex.Message);
    }

    [Fact]
    public async System.Threading.Tasks.Task TaskNotFound_DoesNotCheckPermissions_NorSave()
    {
        GivenTask(null);

        await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(ReassignCommand(), default));

        VerifyAdministrationManagerNotChecked();
        VerifyNoDepartmentManagerCheck();
        VerifyNoManagerOfUserCheck();
        VerifyNothingSaved();
    }

    [Fact]
    public async System.Threading.Tasks.Task LoadsTaskByCommandId()
    {
        GivenTask(Task(_callerId));

        await _handler.Handle(Command(), default);

        _tasks.Verify(r => r.GetByIdAsync(_taskId, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task Creator_UpdatesTask_AndSaves()
    {
        var task = Task(_callerId);
        GivenTask(task);

        await _handler.Handle(Command(), default);

        Assert.Equal("New title", task.Title);
        VerifySavedOnce();
    }

    [Fact]
    public async System.Threading.Tasks.Task Creator_SameAssignee_DoesNotCheckAnyOtherPermission()
    {
        GivenTask(Task(_callerId));

        await _handler.Handle(Command(), default);

        VerifyAdministrationManagerNotChecked();
        VerifyNoDepartmentManagerCheck();
        VerifyNoManagerOfUserCheck();
    }

    [Fact]
    public async System.Threading.Tasks.Task AdministrationManager_NotCreator_UpdatesTask_AndSaves()
    {
        var task = Task(_creatorId);
        GivenTask(task);
        GivenCallerIsAdministrationManager();

        await _handler.Handle(Command(), default);

        Assert.Equal("New title", task.Title);
        VerifySavedOnce();
    }

    [Fact]
    public async System.Threading.Tasks.Task AdministrationManager_SameAssignee_DoesNotCheckDepartmentManager_NorQueryUsers()
    {
        GivenTask(Task(_creatorId));
        GivenCallerIsAdministrationManager();

        await _handler.Handle(Command(), default);

        VerifyNoDepartmentManagerCheck();
        VerifyNoManagerOfUserCheck();
    }

    [Fact]
    public async System.Threading.Tasks.Task DepartmentManager_OfAssigneeDepartment_UpdatesTask_AndSaves()
    {
        var task = Task(_creatorId, assigneeDepartments: new[] { Sales });
        GivenTask(task);
        GivenCallerManagesDepartments(new[] { Sales });

        await _handler.Handle(Command(), default);

        Assert.Equal("New title", task.Title);
        VerifySavedOnce();
    }

    [Fact]
    public async System.Threading.Tasks.Task DepartmentManager_SameAssignee_DoesNotQueryUsers()
    {
        GivenTask(Task(_creatorId, assigneeDepartments: new[] { Sales }));
        GivenCallerManagesDepartments(new[] { Sales });

        await _handler.Handle(Command(), default);

        VerifyNoManagerOfUserCheck();
    }

    [Fact]
    public async System.Threading.Tasks.Task DepartmentManager_CheckReceivesCurrentAssigneeDepartments()
    {
        var received = new List<List<PermissionDto>>();
        GivenTask(Task(_creatorId, assigneeDepartments: new[] { Sales, Marketing }));
        GivenCallerManagesDepartments(new[] { Sales }, received);

        await _handler.Handle(Command(), default);

        var permissions = Assert.Single(received);
        Assert.Equal(2, permissions.Count);
        Assert.Contains(permissions, p => p.DepartmentName == Sales);
        Assert.Contains(permissions, p => p.DepartmentName == Marketing);
    }

    [Fact]
    public async System.Threading.Tasks.Task DepartmentManager_OfAnotherDepartment_ThrowsForbidden()
    {
        GivenTask(Task(_creatorId, assigneeDepartments: new[] { Sales }));
        GivenCallerManagesDepartments(new[] { Marketing });

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Command(), default));
    }

    [Fact]
    public async System.Threading.Tasks.Task NotCreator_NotAdministrationManager_NotDepartmentManager_ThrowsForbidden()
    {
        GivenTask(Task(_creatorId, assigneeDepartments: new[] { Sales }));

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Command(), default));
    }

    [Fact]
    public async System.Threading.Tasks.Task AssigneeWithoutPermissions_NotCreator_ThrowsForbidden()
    {
        GivenTask(Task(_creatorId, assigneeDepartments: Array.Empty<string>()));
        GivenCallerManagesDepartments(new[] { Sales });

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Command(), default));
    }

    [Fact]
    public async System.Threading.Tasks.Task NotCreator_ChecksAdministrationManager_Once()
    {
        GivenTask(Task(_creatorId, assigneeDepartments: new[] { Sales }));

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Command(), default));

        _currentUser.Verify(c => c.IsAdministrationManager(), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task Assignee_IsNotEnough_ToEdit_WhenNotCreatorNorManager()
    {
        var task = Task(_creatorId, assignedTo: _callerId, assigneeDepartments: new[] { Sales });
        GivenTask(task);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(
            Command() with { AssignedToUserId = _callerId }, default));
    }

    [Fact]
    public async System.Threading.Tasks.Task Forbidden_DoesNotModifyTask_NorSave()
    {
        var task = Task(_creatorId, assigneeDepartments: new[] { Sales });
        GivenTask(task);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Command(), default));

        AssertUntouched(task);
        VerifyNothingSaved();
    }

    [Fact]
    public async System.Threading.Tasks.Task Reassign_ToSelf_Updates_WithoutAnyOtherCheck()
    {
        var task = Task(_callerId);
        GivenTask(task);

        await _handler.Handle(Command() with { AssignedToUserId = _callerId }, default);

        Assert.Equal(_callerId, task.AssignedToUserId);
        VerifyAdministrationManagerNotChecked();
        VerifyNoManagerOfUserCheck();
        VerifySavedOnce();
    }

    [Fact]
    public async System.Threading.Tasks.Task Reassign_ToSelf_PermissionsNull_Updates()
    {
        var task = Task(_callerId);
        GivenTask(task);
        GivenCallerPermissionsAreNull();

        await _handler.Handle(Command() with { AssignedToUserId = _callerId }, default);

        Assert.Equal(_callerId, task.AssignedToUserId);
        VerifySavedOnce();
    }

    [Fact]
    public async System.Threading.Tasks.Task Reassign_PermissionsNull_NotSelf_ThrowsForbidden()
    {
        var task = Task(_callerId);
        GivenTask(task);
        GivenCallerPermissionsAreNull();

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(ReassignCommand(), default));

        AssertUntouched(task);
        VerifyNoManagerOfUserCheck();
        VerifyNothingSaved();
    }

    [Fact]
    public async System.Threading.Tasks.Task Reassign_AdministrationManager_Updates_WithoutQueryingUsers()
    {
        var task = Task(_creatorId);
        GivenTask(task);
        GivenCallerIsAdministrationManager();

        await _handler.Handle(ReassignCommand(), default);

        Assert.Equal(_newAssigneeId, task.AssignedToUserId);
        VerifyNoManagerOfUserCheck();
        VerifySavedOnce();
    }

    [Fact]
    public async System.Threading.Tasks.Task Reassign_Creator_ManagerOfNewUser_Updates()
    {
        var task = Task(_callerId);
        GivenTask(task);
        GivenCallerManagesUser(_newAssigneeId, true);

        await _handler.Handle(ReassignCommand(), default);

        Assert.Equal(_newAssigneeId, task.AssignedToUserId);
        VerifySavedOnce();
    }

    [Fact]
    public async System.Threading.Tasks.Task Reassign_Creator_NotManagerOfNewUser_ThrowsForbidden()
    {
        var task = Task(_callerId);
        GivenTask(task);
        GivenCallerManagesUser(_newAssigneeId, false);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(ReassignCommand(), default));

        AssertUntouched(task);
        VerifyNothingSaved();
    }

    [Fact]
    public async System.Threading.Tasks.Task Reassign_ChecksAdministrationManager_Once_BeforeQueryingUsers()
    {
        GivenTask(Task(_callerId));
        GivenCallerManagesUser(_newAssigneeId, true);

        await _handler.Handle(ReassignCommand(), default);

        _currentUser.Verify(c => c.IsAdministrationManager(), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task Reassign_ChecksOnlyTheNewAssignee()
    {
        GivenTask(Task(_callerId));
        GivenCallerManagesUser(_newAssigneeId, true);

        await _handler.Handle(ReassignCommand(), default);

        VerifyManagerOfUserChecked(_newAssigneeId, Times.Once());
        VerifyManagerOfUserChecked(_oldAssigneeId, Times.Never());
        VerifyManagerOfUserChecked(_callerId, Times.Never());
    }

    [Fact]
    public async System.Threading.Tasks.Task Reassign_NewUserUnknown_NotAdministrationManager_ThrowsForbidden()
    {
        var task = Task(_callerId);
        GivenTask(task);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(ReassignCommand(), default));

        AssertUntouched(task);
        VerifyNothingSaved();
    }

    [Fact]
    public async System.Threading.Tasks.Task Reassign_DepartmentManager_ManagerOfNewUser_Updates()
    {
        var task = Task(_creatorId, assigneeDepartments: new[] { Sales });
        GivenTask(task);
        GivenCallerManagesDepartments(new[] { Sales });
        GivenCallerManagesUser(_newAssigneeId, true);

        await _handler.Handle(ReassignCommand(), default);

        Assert.Equal(_newAssigneeId, task.AssignedToUserId);
        VerifySavedOnce();
    }

    [Fact]
    public async System.Threading.Tasks.Task Reassign_DepartmentManager_NotManagerOfNewUser_ThrowsForbidden()
    {
        var task = Task(_creatorId, assigneeDepartments: new[] { Sales });
        GivenTask(task);
        GivenCallerManagesDepartments(new[] { Sales });
        GivenCallerManagesUser(_newAssigneeId, false);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(ReassignCommand(), default));

        AssertUntouched(task);
        VerifyNothingSaved();
    }

    [Fact]
    public async System.Threading.Tasks.Task Reassign_NotAllowedToEdit_ThrowsForbidden_BeforeQueryingUsers()
    {
        GivenTask(Task(_creatorId, assigneeDepartments: new[] { Sales }));
        GivenCallerManagesUser(_newAssigneeId, true);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(ReassignCommand(), default));

        VerifyNoManagerOfUserCheck();
        VerifyNothingSaved();
    }

    [Fact]
    public async System.Threading.Tasks.Task Success_AppliesAllEditableFields()
    {
        var task = Task(_callerId);
        GivenTask(task);
        GivenCallerManagesUser(_newAssigneeId, true);

        await _handler.Handle(ReassignCommand(), default);

        Assert.Equal("New title", task.Title);
        Assert.Equal("New description", task.Description);
        Assert.Equal(TaskStatus.InProgress, task.TaskStatus);
        Assert.Equal(NewStart, task.StartTime);
        Assert.Equal(NewEnd, task.EndTime);
        Assert.Equal(_newAssigneeId, task.AssignedToUserId);
    }

    [Fact]
    public async System.Threading.Tasks.Task Success_NullDescription_ClearsDescription()
    {
        var task = Task(_callerId);
        GivenTask(task);

        await _handler.Handle(Command() with { Description = null }, default);

        Assert.Null(task.Description);
    }

    [Fact]
    public async System.Threading.Tasks.Task Success_DoesNotChangeIdentityTypeCreatorOrParent()
    {
        var parentId = Guid.NewGuid();
        var task = Task(_callerId, TaskType.FollowUp);
        task.ParentTaskId = parentId;
        GivenTask(task);

        await _handler.Handle(Command(), default);

        Assert.Equal(_taskId, task.Id);
        Assert.Equal(TaskType.FollowUp, task.TaskType);
        Assert.Equal(_callerId, task.CreatedByUserId);
        Assert.Equal(parentId, task.ParentTaskId);
    }

    [Fact]
    public async System.Threading.Tasks.Task Success_ByAnotherUser_DoesNotChangeCreator()
    {
        var task = Task(_creatorId);
        GivenTask(task);
        GivenCallerIsAdministrationManager();

        await _handler.Handle(Command(), default);

        Assert.Equal(_creatorId, task.CreatedByUserId);
    }

    public static IEnumerable<object[]> UpdatableTypes() =>
        Enum.GetValues<TaskType>()
            .Where(t => t != TaskType.SubTask)
            .Select(t => new object[] { t });

    [Theory]
    [MemberData(nameof(UpdatableTypes))]
    public async System.Threading.Tasks.Task AnyNonSubTaskType_IsUpdated(TaskType type)
    {
        var task = Task(_callerId, type);
        GivenTask(task);

        await _handler.Handle(Command(), default);

        Assert.Equal("New title", task.Title);
        VerifySavedOnce();
    }

    public static IEnumerable<object[]> AllStatuses() =>
        Enum.GetValues<TaskStatus>().Select(s => new object[] { s });

    [Theory]
    [MemberData(nameof(AllStatuses))]
    public async System.Threading.Tasks.Task AnyStatus_IsApplied(TaskStatus status)
    {
        var task = Task(_callerId);
        GivenTask(task);

        await _handler.Handle(Command() with { Status = status }, default);

        Assert.Equal(status, task.TaskStatus);
    }

    [Fact]
    public async System.Threading.Tasks.Task PassesCancellationToken_ToRepositories_AndSave()
    {
        using var cts = new CancellationTokenSource();
        var task = Task(_callerId);
        _tasks.Setup(r => r.GetByIdAsync(_taskId, cts.Token)).ReturnsAsync(task);
        GivenCallerManagesUser(_newAssigneeId, true, cts.Token);

        await _handler.Handle(ReassignCommand(), cts.Token);

        Assert.Equal(_newAssigneeId, task.AssignedToUserId);
        _unitOfWork.Verify(u => u.SaveChangesAsync(cts.Token), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task Success_EntityIsUpdatedBeforeSaving()
    {
        var task = Task(_callerId);
        GivenTask(task);
        string? titleAtSave = null;
        _unitOfWork.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
                   .Callback(() => titleAtSave = task.Title);

        await _handler.Handle(Command(), default);

        Assert.Equal("New title", titleAtSave);
    }

    [Fact]
    public async System.Threading.Tasks.Task TaskRepositoryException_Propagates()
    {
        _tasks.Setup(r => r.GetByIdAsync(_taskId, It.IsAny<CancellationToken>()))
              .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Command(), default));

        VerifyNothingSaved();
    }

    [Fact]
    public async System.Threading.Tasks.Task UserRepositoryException_Propagates_AndDoesNotSave()
    {
        var task = Task(_callerId);
        GivenTask(task);
        var permissions = _currentUser.Object.Permissions;
        _users.Setup(r => r.IsManagerOfUserAsync(_newAssigneeId, permissions, It.IsAny<CancellationToken>()))
              .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(ReassignCommand(), default));

        AssertUntouched(task);
        VerifyNothingSaved();
    }

    [Fact]
    public async System.Threading.Tasks.Task SaveChangesException_Propagates()
    {
        GivenTask(Task(_callerId));
        _unitOfWork.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
                   .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Command(), default));
    }
}