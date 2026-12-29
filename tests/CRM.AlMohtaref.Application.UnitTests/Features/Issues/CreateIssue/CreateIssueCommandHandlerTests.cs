using CRM.AlMohtaref.Application.Features.Issues.CreateIssue;
using CRM.AlMohtaref.Application.Features.Tasks.CreateTask;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Issues;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;
using Moq;
using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues.CreateIssue;

public class CreateIssueCommandHandlerTests
{
    private readonly Mock<IIssueRepository> _issues = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly Mock<ISender> _sender = new();
    private readonly Mock<IUnitOfWork> _uow = new();
    private readonly CreateIssueCommandHandler _handler;

    private readonly Guid _userId = Guid.NewGuid();
    private readonly Guid _assignedUserId = Guid.NewGuid();
    private readonly Guid _createdTaskId = Guid.NewGuid();
    private Issue? _added;
    private CreateTaskCommand? _sentTaskCommand;

    public CreateIssueCommandHandlerTests()
    {
        _handler = new CreateIssueCommandHandler(
            _issues.Object,
            _currentUser.Object,
            _sender.Object,
            _uow.Object);

        _currentUser.Setup(u => u.UserId).Returns(_userId);

        _issues.Setup(r => r.Add(It.IsAny<Issue>()))
            .Callback<Issue>(i => _added = i);

        _sender.Setup(s => s.Send(It.IsAny<CreateTaskCommand>(), It.IsAny<CancellationToken>()))
            .Callback<IRequest<Guid>, CancellationToken>((cmd, _) => _sentTaskCommand = (CreateTaskCommand)cmd)
            .ReturnsAsync(_createdTaskId);
    }

    private CreateIssueCommand Cmd(
        string title = "عنوان المشكلة",
        string? description = "وصف المشكلة",
        IssueType issueType = IssueType.Course,
        DateTime? startTime = null,
        DateTime? endTime = null,
        Guid? assignedToUserId = null,
        List<CreateSubTaskItemCommand>? subTasks = null) =>
        new(
            Title: title,
            Description: description,
            IssueType: issueType,
            StartTime: startTime ?? new DateTime(2026, 12, 24, 10, 0, 0, DateTimeKind.Utc),
            EndTime: endTime ?? new DateTime(2026, 12, 24, 12, 0, 0, DateTimeKind.Utc),
            AssignedToUserId: assignedToUserId ?? _assignedUserId,
            SubTasks: subTasks);


    // ================= Success =================

    [Fact]
    public async Task ValidCommand_AddsIssue_SendsInternalTaskCommand_AssignsTaskAndReturnsIssueId()
    {
        var command = Cmd();

        var id = await _handler.Handle(command, default);

        Assert.NotNull(_added);
        Assert.Equal(id, _added!.Id);
        Assert.NotEqual(Guid.Empty, id);
        Assert.Equal(command.Title, _added.Title);
        Assert.Equal(command.Description, _added.Description);
        Assert.Equal(_userId, _added.CreatedByUserId);
        Assert.Equal(_createdTaskId, _added.TaskId);

        Assert.NotNull(_sentTaskCommand);
        Assert.Equal(TaskType.Issue, _sentTaskCommand!.Type);
        Assert.Equal(TaskStatus.Pending, _sentTaskCommand.TaskStatus);
        Assert.Equal(_added.Id, _sentTaskCommand.IssueId);
        Assert.Equal(command.StartTime, _sentTaskCommand.StartTime);
        Assert.Equal(command.EndTime, _sentTaskCommand.EndTime);
        Assert.Equal(command.AssignedToUserId, _sentTaskCommand.AssignedToUserId);
        Assert.Null(_sentTaskCommand.ParentTaskId);
        Assert.Null(_sentTaskCommand.CampaignId);
        Assert.True(_sentTaskCommand.IsInternal);
    }

    [Fact]
    public async Task NewIssue_IsOpen_WithoutResolutionNote_AndAssignedToCreatedTask()
    {
        await _handler.Handle(Cmd(), default);

        Assert.Equal(IssueStatus.Open, _added!.IssueStatus);
        Assert.Null(_added.ResolutionNote);
        Assert.Equal(_createdTaskId, _added.TaskId);
    }

    [Fact]
    public async Task NullDescription_IsAccepted()
    {
        await _handler.Handle(Cmd(description: null), default);

        Assert.Null(_added!.Description);
    }

    [Fact]
    public async Task EachCall_CreatesADifferentIssueId()
    {
        var first = await _handler.Handle(Cmd(), default);
        var second = await _handler.Handle(Cmd(), default);

        Assert.NotEqual(first, second);
    }

    [Fact]
    public async Task Adds_ThenSendsTask_ThenSavesOnce_InThisOrder()
    {
        var calls = new List<string>();
        _issues.Setup(r => r.Add(It.IsAny<Issue>())).Callback<Issue>(_ => calls.Add("add"));
        _sender.Setup(s => s.Send(It.IsAny<CreateTaskCommand>(), It.IsAny<CancellationToken>()))
            .Callback(() => calls.Add("send"))
            .ReturnsAsync(_createdTaskId);
        _uow.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .Callback(() => calls.Add("save"))
            .ReturnsAsync(1);

        await _handler.Handle(Cmd(), default);

        Assert.Equal(new[] { "add", "send", "save" }, calls);
    }

    [Fact]
    public async Task PassesCancellationToken_ToSenderAndSave()
    {
        using var cts = new CancellationTokenSource();

        await _handler.Handle(Cmd(), cts.Token);

        _sender.Verify(s => s.Send(It.IsAny<CreateTaskCommand>(), cts.Token), Times.Once);
        _uow.Verify(u => u.SaveChangesAsync(cts.Token), Times.Once);
    }

    // ================= Failure & Edge Cases =================

    [Fact]
    public async Task SendTaskThrows_PropagatesAndDoesNotSave()
    {
        _sender.Setup(s => s.Send(It.IsAny<CreateTaskCommand>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("task error"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Cmd(), default));
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task SaveThrows_Propagates()
    {
        _uow.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Cmd(), default));
    }
}
