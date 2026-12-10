using CRM.AlMohtaref.Application.Features.Notes;
using CRM.AlMohtaref.Application.Features.Notes.CreateNote;

namespace CRM.AlMohtaref.Api.Contracts.Contacts;

public record UpdateContactRequest(string fullName, string phoneNumber , List<Guid> tagIds)
{
    public UpdateContactCommand ToCommand(Guid contactId) => new(contactId, fullName, phoneNumber, tagIds);
}
