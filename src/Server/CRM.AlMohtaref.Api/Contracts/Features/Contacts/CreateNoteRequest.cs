using CRM.AlMohtaref.Application.Features.Notes.CreateNote;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Api.Contracts.Features.Contacts;

public sealed record CreateNoteRequest(string Text, NoteSource Source)
{
    public CreateNoteCommand ToCommand(Guid contactId) => new(contactId, Text, Source);
}
