using CRM.AlMohtaref.Application.Features.Contacts.Dtos;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail;
using CRM.AlMohtaref.Application.Features.Contacts.GetContact;
using CRM.AlMohtaref.Application.Features.Contacts.GetContacts;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface IContactRepository :
    ISearchRepository<GetContactsQuery, ContactsPageDto>,
    IGetDetailRepository<ContactDetailDto, GetContactQuery>,
    IExistsRepository<Contact, Guid>,
    IGetByIdRepository<Contact, Guid>
{
    Task<bool> PhoneExistsAsync(Guid id, string phoneNumber, CancellationToken ct = default);

    Task<List<Contact>> GetMatchingAsync(IReadOnlyCollection<string> phones, IReadOnlyCollection<string> names, CancellationToken ct = default);

    Task<List<ContactItemDto>> GetContactsForDistributionAsync(Guid? campaignId, Guid? trackId, LeadStatus? leadStatus, ContactStatus? contactStatus, PaymentStatus? paymentStatus, IReadOnlyCollection<Guid>? tagIds, int maxCount, CancellationToken ct = default);

    void Add(Contact contact);

    Task<bool> ValidateContactsWithStudentsAsync(Dictionary<Guid, List<Guid>> contactStudentsMap, CancellationToken ct = default);
}
