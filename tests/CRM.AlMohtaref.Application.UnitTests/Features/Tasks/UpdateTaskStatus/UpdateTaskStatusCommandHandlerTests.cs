using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Tasks.UpdateTaskStatus;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Users;
using Moq;
using Task = System.Threading.Tasks.Task;
using TaskEntity = CRM.AlMohtaref.Domain.Entities.Tasks.Task;
using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Tasks.UpdateTaskStatus;

public class UpdateTaskStatusCommandHandlerTests
{
    private readonly Mock<ITaskRepository> _tasks = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly Mock<IUserRepository> _users = new();
    private readonly UpdateTaskStatusCommandHandler _handler;

    private readonly Guid _taskId = Guid.NewGuid();
    private readonly Guid _assigneeId = Guid.NewGuid();
    private readonly Guid _otherUserId = Guid.NewGuid();

    public UpdateTaskStatusCommandHandlerTests()
    {
        _handler = new UpdateTaskStatusCommandHandler(_tasks.Object, _currentUser.Object, _users.Object);

        _currentUser.Setup(u => u.UserId).Returns(_assigneeId);
        _currentUser.Setup(u => u.Permissions).Returns([]);
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(false);

        _tasks
            .Setup(r => r.GetByIdNoTrackingAsync(_taskId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(CreateTask(_assigneeId));

        _tasks
            .Setup(r => r.UpdateStatusAsync(
                It.IsAny<Guid>(), It.IsAny<TaskStatus>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
    }

    // ---------- Helpers ----------

    private UpdateTaskStatusCommand Cmd(TaskStatus status = TaskStatus.InProgress) => new(_taskId, status);

    private static TaskEntity CreateTask(Guid assignedToUserId)
    {
        var task = (TaskEntity)Activator.CreateInstance(typeof(TaskEntity), nonPublic: true)!;
        typeof(TaskEntity).GetProperty(nameof(TaskEntity.AssignedToUserId))!.SetValue(task, assignedToUserId);
        return task;
    }

    public static IEnumerable<object[]> AllStatuses() =>
        Enum.GetValues<TaskStatus>().Select(s => new object[] { s });

    // ================= Success & Authorization =================

    [Theory]
    [MemberData(nameof(AllStatuses))]
    public async Task Assignee_UpdatesStatusSuccessfully_ForAllStatuses(TaskStatus status)
    {
        await _handler.Handle(Cmd(status), default);

        _tasks.Verify(r => r.UpdateStatusAsync(_taskId, status, It.IsAny<CancellationToken>()), Times.Once);
        _users.Verify(u => u.IsManagerOfUserAsync(It.IsAny<Guid>(), It.IsAny<List<UserPermission>>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task AdministrationManager_CanUpdateOtherUsersTask()
    {
        _currentUser.Setup(u => u.UserId).Returns(_otherUserId);
        _currentUser.Setup(u => u.IsAdministrationManager()).Returns(true);

        await _handler.Handle(Cmd(), default);

        _tasks.Verify(r => r.UpdateStatusAsync(_taskId, TaskStatus.InProgress, It.IsAny<CancellationToken>()), Times.Once);
        _users.Verify(u => u.IsManagerOfUserAsync(It.IsAny<Guid>(), It.IsAny<List<UserPermission>>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task DirectManager_CanUpdateSubordinateTask()
    {
        var permissions = new List<UserPermission>();
        _currentUser.Setup(u => u.UserId).Returns(_otherUserId);
        _currentUser.Setup(u => u.Permissions).Returns(permissions);
        _users
            .Setup(u => u.IsManagerOfUserAsync(_assigneeId, permissions, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        await _handler.Handle(Cmd(), default);

        _tasks.Verify(r => r.UpdateStatusAsync(_taskId, TaskStatus.InProgress, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task PassesCancellationToken_ToAllRepositoryCalls()
    {
        using var cts = new CancellationTokenSource();
        var permissions = new List<UserPermission>();
        _currentUser.Setup(u => u.UserId).Returns(_otherUserId);
        _currentUser.Setup(u => u.Permissions).Returns(permissions);
        _users
            .Setup(u => u.IsManagerOfUserAsync(_assigneeId, permissions, cts.Token))
            .ReturnsAsync(true);

        await _handler.Handle(Cmd(), cts.Token);

        _tasks.Verify(r => r.GetByIdNoTrackingAsync(_taskId, cts.Token), Times.Once);
        _users.Verify(u => u.IsManagerOfUserAsync(_assigneeId, permissions, cts.Token), Times.Once);
        _tasks.Verify(r => r.UpdateStatusAsync(_taskId, TaskStatus.InProgress, cts.Token), Times.Once);
    }

    // ================= Failure & Edge Cases =================

    [Fact]
    public async Task TaskNotFound_ThrowsNotFoundException_AndDoesNotUpdate()
    {
        _tasks
            .Setup(r => r.GetByIdNoTrackingAsync(_taskId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((TaskEntity?)null);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Cmd(), default));

        Assert.Equal("المهمة غير موجودة", ex.Message);
        _tasks.Verify(r => r.UpdateStatusAsync(It.IsAny<Guid>(), It.IsAny<TaskStatus>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task UnauthorizedUser_ThrowsForbiddenException_AndDoesNotUpdate()
    {
        _currentUser.Setup(u => u.UserId).Returns(_otherUserId);
        _users
            .Setup(u => u.IsManagerOfUserAsync(_assigneeId, It.IsAny<List<UserPermission>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(), default));

        Assert.Equal("ليس لديك صلاحية لتحديث حالة المهمة", ex.Message);
        _tasks.Verify(r => r.UpdateStatusAsync(It.IsAny<Guid>(), It.IsAny<TaskStatus>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task NonAssigneeWithNullPermissions_ThrowsForbiddenException_WithoutCheckingManager()
    {
        _currentUser.Setup(u => u.UserId).Returns(_otherUserId);
        _currentUser.Setup(u => u.Permissions).Returns(value: null);

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(), default));

        Assert.Equal("ليس لديك صلاحية لتحديث حالة المهمة", ex.Message);
        _users.Verify(u => u.IsManagerOfUserAsync(It.IsAny<Guid>(), It.IsAny<List<UserPermission>>(), It.IsAny<CancellationToken>()), Times.Never);
        _tasks.Verify(r => r.UpdateStatusAsync(It.IsAny<Guid>(), It.IsAny<TaskStatus>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task UpdateReturnsFalse_ThrowsNotFoundExceptionWithExpectedMessage()
    {
        _tasks
            .Setup(r => r.UpdateStatusAsync(_taskId, It.IsAny<TaskStatus>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Cmd(), default));

        Assert.Equal("حدث خطأ أثناء تحديث حالة المهمة", ex.Message);
    }
}
