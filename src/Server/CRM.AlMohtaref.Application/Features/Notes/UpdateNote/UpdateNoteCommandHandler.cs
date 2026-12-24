using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Notes.UpdateNote;

public class UpdateNoteCommandHandler(INoteRepository noteRepository, ICurrentUserService currentUser, IUnitOfWork unitOfWork) 
    : IOwnershipChecker<Guid>, IRequestHandler<UpdateNoteCommand>
{
    public async Task Handle(UpdateNoteCommand request, CancellationToken cancellationToken)
    {
        var note = await noteRepository.GetByIdAsync(request.Id, cancellationToken)
            ?? throw new NotFoundException("الملاحظة غير موجودة");

        if (!await IsOwnerAsync(note.CreatedByUserId, cancellationToken))
        {
            throw new ForbiddenException("لا تملك صلاحية تعديل هذه الملاحظة، يُسمح فقط لصاحب الملاحظة أو مدير الإدارة بتعديلها");
        }

        note.Update(request.Text, request.Source);

        await unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public Task<bool> IsOwnerAsync(Guid id, CancellationToken ct = default)
    {
        return Task.FromResult(currentUser.UserId == id 
            || currentUser.IsAdministrationManager());
    }
}
