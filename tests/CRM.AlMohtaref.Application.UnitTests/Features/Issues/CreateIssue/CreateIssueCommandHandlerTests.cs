using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Issues.CreateIssue;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Issues;
using CRM.AlMohtaref.Domain.Enums;
using Moq;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues.CreateIssue;

public class CreateIssueCommandHandlerTests
{
    private readonly Mock<IIssueRepository> _issues = new();
    private readonly Mock<IUnitOfWork> _uow = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly CreateIssueCommandHandler _handler;

    private readonly Guid _userId = Guid.NewGuid();
    private Issue? _added;

    public CreateIssueCommandHandlerTests()
    {
        _handler = new CreateIssueCommandHandler(_issues.Object, _uow.Object, _currentUser.Object);

        _currentUser.Setup(u => u.UserId).Returns(_userId);

        _issues.Setup(r => r.Add(It.IsAny<Issue>())).Callback<Issue>(i => _added = i);
    }

    private static CreateIssueCommand Cmd(string title = "عنوان المشكلة", string? description = "وصف المشكلة") =>
        new(title, description);

    // ================= Success =================

    [Fact]
    public async Task ValidCommand_AddsIssueWithCommandData_AndReturnsItsId()
    {
        var id = await _handler.Handle(Cmd(), default);

        Assert.NotNull(_added);
        Assert.Equal(id, _added!.Id);
        Assert.NotEqual(Guid.Empty, id);
        Assert.Equal("عنوان المشكلة", _added.Title);
        Assert.Equal("وصف المشكلة", _added.Description);
        Assert.Equal(_userId, _added.CreatedByUserId);
    }

    [Fact]
    public async Task NewIssue_IsOpen_WithoutResolutionNote_AndWithoutTask()
    {
        await _handler.Handle(Cmd(), default);

        Assert.Equal(IssueStatus.Open, _added!.IssueStatus);
        Assert.Null(_added.ResolutionNote);
        Assert.Null(_added.TaskId);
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
    public async Task Adds_ThenSavesOnce_InThisOrder()
    {
        var calls = new List<string>();
        _issues.Setup(r => r.Add(It.IsAny<Issue>())).Callback<Issue>(_ => calls.Add("add"));
        _uow.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .Callback(() => calls.Add("save"))
            .ReturnsAsync(1);

        await _handler.Handle(Cmd(), default);

        Assert.Equal(new[] { "add", "save" }, calls);
    }

    [Fact]
    public async Task PassesCancellationToken_ToSave()
    {
        using var cts = new CancellationTokenSource();

        await _handler.Handle(Cmd(), cts.Token);

        _uow.Verify(u => u.SaveChangesAsync(cts.Token), Times.Once);
    }

    // ================= Failure & Edge Cases =================

    [Fact]
    public async Task SaveThrows_Propagates()
    {
        _uow.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _handler.Handle(Cmd(), default));
    }
}
