using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Notes.CreateNote;

public class CreateNoteCommandHandler(INoteRepository noteRepository, IContactRepository contactRepository,
    IUnitOfWork unitOfWork, ICurrentUserService currentUser)
    : IRequestHandler<CreateNoteCommand, Guid>
{
    public async Task<Guid> Handle(CreateNoteCommand request, CancellationToken cancellationToken)
    {
        if (!await contactRepository.ExistsAsync(request.ContactId, cancellationToken))
        {
            throw new NotFoundException($"العميل صاحب المعرّف '{request.ContactId}' غير موجود.");
        }

        var note = new Note(
            Guid.NewGuid(),
            request.Text,
            request.ContactId,
            request.Source,
            currentUser.UserId
        );

        noteRepository.Add(note);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return note.Id;
    }
}
