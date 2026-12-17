namespace CRM.AlMohtaref.Api.Contracts.Features.Contacts;

public sealed record UpdateContactRequest(string FullName, string PhoneNumber, List<Guid> TagIds)
{
    public UpdateContactCommand ToCommand(Guid contactId) => new(contactId, FullName, PhoneNumber, TagIds);
}
