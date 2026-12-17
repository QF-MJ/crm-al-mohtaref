using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Domain.Entities.Campaigns;

namespace CRM.AlMohtaref.Application.Interfaces.Services;

public interface IContactsImportService
{
    Task<List<SheetImportSummaryDto>> ImportAsync(IReadOnlyCollection<Campaign> campaigns, ContactMatchMode matchMode, CancellationToken ct);
}