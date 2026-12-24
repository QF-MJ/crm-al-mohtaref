using CRM.AlMohtaref.Application.Features.Notes.UpdateNote;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Api.Contracts.Features.Contacts;

public sealed record UpdateNoteRequest(string Text, NoteSource Source)
{
    public UpdateNoteCommand ToCommand(Guid id) => new(id, Text, Source);
}
