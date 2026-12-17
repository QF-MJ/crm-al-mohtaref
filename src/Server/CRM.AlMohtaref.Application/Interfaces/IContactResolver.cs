using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Entities.Students;

namespace CRM.AlMohtaref.Application.Interfaces;

// Scoped and stateful: LoadAsync loads the existing contacts of a sheet, Resolve then finds or creates them.
public interface IContactResolver
{
    Task LoadAsync(IReadOnlyCollection<ParsedRow> rows, ContactMatchMode mode, CancellationToken ct);

    (Contact Contact, Student? Student) Resolve(ParsedRow row, Guid? userId);
}