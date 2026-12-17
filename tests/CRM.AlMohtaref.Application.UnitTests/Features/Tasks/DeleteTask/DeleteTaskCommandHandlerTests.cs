using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Tasks.DeleteTask;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using Moq;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Tasks.DeleteTask;

public class DeleteTaskCommandHandlerTests
{
    private readonly Mock<ITaskRepository> _tasks = new();
    private readonly DeleteTaskCommandHandler _handler;

    private readonly Guid _taskId = Guid.NewGuid();

    public DeleteTaskCommandHandlerTests()
    {
        _handler = new DeleteTaskCommandHandler(_tasks.Object);
    }

    private DeleteTaskCommand Command() => new(_taskId);

    private void GivenExists(bool exists, CancellationToken ct = default) =>
        _tasks.Setup(r => r.ExistsAsync(_taskId, ct)).ReturnsAsync(exists);

    private void GivenHasDependencies(bool value, CancellationToken ct = default) =>
        _tasks.Setup(r => r.HasDependenciesAsync(_taskId, ct)).ReturnsAsync(value);

    private void VerifyNothingDeleted() =>
        _tasks.Verify(r => r.DeleteByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);

    [Fact]
    public async System.Threading.Tasks.Task TaskNotFound_ThrowsNotFound()
    {
        GivenExists(false);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Command(), default));

        Assert.Contains(_taskId.ToString(), ex.Message);
    }

    [Fact]
    public async System.Threading.Tasks.Task TaskNotFound_DoesNotCheckDependencies_NorDelete()
    {
        GivenExists(false);

        await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Command(), default));

        _tasks.Verify(r => r.HasDependenciesAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        VerifyNothingDeleted();
    }

    [Fact]
    public async System.Threading.Tasks.Task ExistingTaskWithoutDependencies_IsDeleted()
    {
        GivenExists(true);
        GivenHasDependencies(false);

        await _handler.Handle(Command(), default);

        _tasks.Verify(r => r.DeleteByIdAsync(_taskId, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task ChecksExistence_ThenDependencies_ThenDeletes()
    {
        var calls = new List<string>();
        _tasks.Setup(r => r.ExistsAsync(_taskId, It.IsAny<CancellationToken>()))
              .Callback(() => calls.Add("exists"))
              .ReturnsAsync(true);
        _tasks.Setup(r => r.HasDependenciesAsync(_taskId, It.IsAny<CancellationToken>()))
              .Callback(() => calls.Add("dependencies"))
              .ReturnsAsync(false);
        _tasks.Setup(r => r.DeleteByIdAsync(_taskId, It.IsAny<CancellationToken>()))
              .Callback(() => calls.Add("delete"));

        await _handler.Handle(Command(), default);

        Assert.Equal(new[] { "exists", "dependencies", "delete" }, calls);
    }

    [Fact]
    public async System.Threading.Tasks.Task TaskWithDependencies_ThrowsConflict()
    {
        GivenExists(true);
        GivenHasDependencies(true);

        var ex = await Assert.ThrowsAsync<ConflictException>(() => _handler.Handle(Command(), default));

        Assert.Contains(_taskId.ToString(), ex.Message);
    }

    [Fact]
    public async System.Threading.Tasks.Task TaskWithDependencies_DoesNotDelete()
    {
        GivenExists(true);
        GivenHasDependencies(true);

        await Assert.ThrowsAsync<ConflictException>(() => _handler.Handle(Command(), default));

        VerifyNothingDeleted();
    }

    [Fact]
    public async System.Threading.Tasks.Task UsesCommandTaskIdForEveryRepositoryCall()
    {
        GivenExists(true);
        GivenHasDependencies(false);

        await _handler.Handle(Command(), default);

        _tasks.Verify(r => r.ExistsAsync(_taskId, It.IsAny<CancellationToken>()), Times.Once);
        _tasks.Verify(r => r.HasDependenciesAsync(_taskId, It.IsAny<CancellationToken>()), Times.Once);
        _tasks.Verify(r => r.DeleteByIdAsync(_taskId, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task PassesCancellationToken_ToEveryRepositoryCall()
    {
        using var cts = new CancellationTokenSource();
        GivenExists(true, cts.Token);
        GivenHasDependencies(false, cts.Token);

        await _handler.Handle(Command(), cts.Token);

        _tasks.Verify(r => r.ExistsAsync(_taskId, cts.Token), Times.Once);
        _tasks.Verify(r => r.HasDependenciesAsync(_taskId, cts.Token), Times.Once);
        _tasks.Verify(r => r.DeleteByIdAsync(_taskId, cts.Token), Times.Once);
    }

    [Fact]
    public async System.Threading.Tasks.Task ExistsException_Propagates_AndDoesNotDelete()
    {
        _tasks.Setup(r => r.ExistsAsync(_taskId, It.IsAny<CancellationToken>()))
              .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Command(), default));

        VerifyNothingDeleted();
    }

    [Fact]
    public async System.Threading.Tasks.Task DependenciesException_Propagates_AndDoesNotDelete()
    {
        GivenExists(true);
        _tasks.Setup(r => r.HasDependenciesAsync(_taskId, It.IsAny<CancellationToken>()))
              .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Command(), default));

        VerifyNothingDeleted();
    }

    [Fact]
    public async System.Threading.Tasks.Task DeleteException_Propagates()
    {
        GivenExists(true);
        GivenHasDependencies(false);
        _tasks.Setup(r => r.DeleteByIdAsync(_taskId, It.IsAny<CancellationToken>()))
              .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Command(), default));
    }
}