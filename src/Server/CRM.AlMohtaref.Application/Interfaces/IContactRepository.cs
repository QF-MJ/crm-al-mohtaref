using CRM.AlMohtaref.Application.Features.Contacts.GetContacts;
using CRM.AlMohtaref.Domain.Entities.Contacts;

namespace CRM.AlMohtaref.Application.Interfaces
{
    public interface IContactRepository
    {
        Task<ContactsPageDto> SearchAsync(GetContactsQuery query, CancellationToken ct);

        // contacts matching any of the phones or names, with students and tags (tracked)
        Task<List<Contact>> GetMatchingAsync(IReadOnlyCollection<string> phones, IReadOnlyCollection<string> names, CancellationToken ct = default);

        void Add(Contact contact);
    }
}