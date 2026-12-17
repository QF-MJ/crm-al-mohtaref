using CRM.AlMohtaref.Application.Features.Notes.CreateNote;

namespace CRM.AlMohtaref.Api.Contracts.Features.Contacts;

public sealed record CreateNoteRequest(string Text)
{
    public CreateNoteCommand ToCommand(Guid contactId) => new(contactId, Text);
}
