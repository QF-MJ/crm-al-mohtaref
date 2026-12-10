using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Tasks;
using CRM.AlMohtaref.Application.Features.Tasks.UpdateTaskStatus;
using CRM.AlMohtaref.Application.Interfaces;
using Moq;
using TaskStatus = CRM.AlMohtaref.Domain.Entities.Tasks.TaskStatus;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Tasks.UpdateTaskStatus;

// Handler = business rules only: delegates the update to the repository and
// turns a "false" result into a BadRequestException.
// Input-shape rules belong to the validator and are NOT retested here.
public class UpdateTaskStatusCommandHandlerTests
{
    private readonly Mock<ITaskRepository> _tasks = new();
    private readonly UpdateTaskStatusCommandHandler _handler;

    private readonly Guid _taskId = Guid.NewGuid();

    public UpdateTaskStatusCommandHandlerTests()
    {
        _handler = new UpdateTaskStatusCommandHandler(_tasks.Object);

        _tasks
            .Setup(r => r.UpdateStatusAsync(
                It.IsAny<Guid>(), It.IsAny<TaskStatus>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
    }

    // ---------- Helpers ----------

    private UpdateTaskStatusCommand Cmd(TaskStatus status = TaskStatus.InProgress) => new(_taskId, status);

    private void GivenUpdateFails() =>
        _tasks
            .Setup(r => r.UpdateStatusAsync(
                It.IsAny<Guid>(), It.IsAny<TaskStatus>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

    public static IEnumerable<object[]> AllStatuses() =>
        Enum.GetValues<TaskStatus>().Select(s => new object[] { s });

    // ================= Success =================

    [Fact]
    public async Task Success_DoesNotThrow()
    {
        var ex = await Record.ExceptionAsync(() => _handler.Handle(Cmd(), default));

        Assert.Null(ex);
    }

    [Theory]
    [MemberData(nameof(AllStatuses))]
    public async Task Success_PassesTaskIdAndStatusToRepository(TaskStatus status)
    {
        await _handler.Handle(Cmd(status), default);

        _tasks.Verify(r => r.UpdateStatusAsync(_taskId, status, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task PassesCancellationTokenToRepository()
    {
        using var cts = new CancellationTokenSource();

        await _handler.Handle(Cmd(), cts.Token);

        _tasks.Verify(r => r.UpdateStatusAsync(_taskId, TaskStatus.InProgress, cts.Token), Times.Once);
    }

    [Fact]
    public async Task CallsRepositoryExactlyOnce()
    {
        await _handler.Handle(Cmd(), default);

        _tasks.Verify(r => r.UpdateStatusAsync(
            It.IsAny<Guid>(), It.IsAny<TaskStatus>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    // ================= Failure =================

    [Fact]
    public async Task RepositoryReturnsFalse_ThrowsBadRequest()
    {
        GivenUpdateFails();

        await Assert.ThrowsAsync<BadRequestException>(() => _handler.Handle(Cmd(), default));
    }

    [Fact]
    public async Task RepositoryReturnsFalse_ExceptionHasExpectedMessage()
    {
        GivenUpdateFails();

        var ex = await Assert.ThrowsAsync<BadRequestException>(() => _handler.Handle(Cmd(), default));

        Assert.Equal("حدث خطأ أثناء تحديث حالة المهمة", ex.Message);
    }

    [Fact]
    public async Task RepositoryThrows_ExceptionIsNotSwallowed()
    {
        _tasks
            .Setup(r => r.UpdateStatusAsync(
                It.IsAny<Guid>(), It.IsAny<TaskStatus>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("db down"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Cmd(), default));
    }
}