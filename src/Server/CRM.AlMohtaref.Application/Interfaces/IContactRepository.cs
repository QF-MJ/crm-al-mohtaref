using CRM.AlMohtaref.Application.Features.Contacts;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail;
using CRM.AlMohtaref.Application.Features.Contacts.GetContacts;
using CRM.AlMohtaref.Domain.Entities.Contacts;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface IContactRepository
{
    Task<ContactsPageDto> SearchAsync(GetContactsQuery query, CancellationToken ct);

    Task<ContactDetailDto?> GetDetailAsync(GetContactQuery query, CancellationToken ct);

    Task<bool> ExistsAsync(Guid id, CancellationToken ct);

    Task<Contact> GetByIdAsync(Guid id, CancellationToken ct);

    Task<bool> PhoneExistsAsync(Guid id, string phoneNumber, CancellationToken ct);
   
    // contacts matching any of the phones or names, with students and tags (tracked)
    Task<List<Contact>> GetMatchingAsync(IReadOnlyCollection<string> phones, IReadOnlyCollection<string> names, CancellationToken ct = default);

    void Add(Contact contact);

    Task<bool> ValidateContactsWithStudentsAsync(Dictionary<Guid, List<Guid>> contactStudentsMap, CancellationToken ct = default);
}