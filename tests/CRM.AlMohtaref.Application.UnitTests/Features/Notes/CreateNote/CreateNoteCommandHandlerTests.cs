using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Notes.CreateNote;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Enums;
using Moq;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Notes.CreateNote;

public class CreateNoteCommandHandlerTests
{
    private readonly Mock<INoteRepository> _noteRepo = new();
    private readonly Mock<IContactRepository> _contactRepo = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();

    private readonly Guid _userId = Guid.NewGuid();
    private readonly CreateNoteCommand _command = new(Guid.NewGuid(), "ولي الأمر طلب اتصال مساءً", NoteSource.User);

    private CreateNoteCommandHandler CreateHandler() =>
        new(_noteRepo.Object, _contactRepo.Object, _unitOfWork.Object, _currentUser.Object);

    private void SetupContactExists(bool exists) =>
        _contactRepo
            .Setup(r => r.ExistsAsync(_command.ContactId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(exists);

    [Fact]
    public async Task Handle_ContactExists_AddsNoteWithCorrectData_AndReturnsItsId()
    {
        SetupContactExists(true);
        _currentUser.Setup(u => u.UserId).Returns(_userId);
        _unitOfWork.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>())).ReturnsAsync(1);

        Note? added = null;
        _noteRepo.Setup(r => r.Add(It.IsAny<Note>())).Callback<Note>(n => added = n);

        var id = await CreateHandler().Handle(_command, CancellationToken.None);

        Assert.NotNull(added);
        Assert.NotEqual(Guid.Empty, id);
        Assert.Equal(added!.Id, id);
        Assert.Equal(_command.Text, added.Text);
        Assert.Equal(_command.ContactId, added.ContactId);
        Assert.Equal(_userId, added.CreatedByUserId);
    }

    [Fact]
    public async Task Handle_ContactExists_SavesExactlyOnce_AfterAdd()
    {
        SetupContactExists(true);
        _currentUser.Setup(u => u.UserId).Returns(_userId);
        var sequence = new MockSequence();
        var strictRepo = new Mock<INoteRepository>(MockBehavior.Strict);
        var strictUow = new Mock<IUnitOfWork>(MockBehavior.Strict);
        strictRepo.InSequence(sequence).Setup(r => r.Add(It.IsAny<Note>()));
        strictUow.InSequence(sequence).Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>())).ReturnsAsync(1);

        var handler = new CreateNoteCommandHandler(strictRepo.Object, _contactRepo.Object, strictUow.Object, _currentUser.Object);

        await handler.Handle(_command, CancellationToken.None);

        strictRepo.Verify(r => r.Add(It.IsAny<Note>()), Times.Once);
        strictUow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Handle_ContactNotFound_ThrowsNotFound_AndDoesNotAddOrSave()
    {
        SetupContactExists(false);
        _currentUser.Setup(u => u.UserId).Returns(_userId);

        await Assert.ThrowsAsync<NotFoundException>(() =>
            CreateHandler().Handle(_command, CancellationToken.None));

        _noteRepo.Verify(r => r.Add(It.IsAny<Note>()), Times.Never);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Handle_PassesCancellationToken_ToRepositoryAndUnitOfWork()
    {
        using var cts = new CancellationTokenSource();
        SetupContactExists(true);
        _currentUser.Setup(u => u.UserId).Returns(_userId);
        _unitOfWork.Setup(u => u.SaveChangesAsync(cts.Token)).ReturnsAsync(1);

        await CreateHandler().Handle(_command, cts.Token);

        _contactRepo.Verify(r => r.ExistsAsync(_command.ContactId, cts.Token), Times.Once);
        _unitOfWork.Verify(u => u.SaveChangesAsync(cts.Token), Times.Once);
    }
}