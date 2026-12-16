using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Domain.Entities.Campaigns;

namespace CRM.AlMohtaref.Application.Interfaces;

// Imports the new rows of ALL sheets of the given campaigns (each campaign must have a SpreadsheetId):
//   1 DB request  : question mappings of all sheets
//   1 Google request per spreadsheet (headers + new rows of all its sheets together)
//   1 DB request  : existing contacts / students / tags of all rows
//   1 DB request  : existing leads
//   1 SaveChanges
// Sheets without new rows are not reported.
public interface IContactsImportService
{
    Task<List<SheetImportSummaryDto>> ImportAsync(IReadOnlyCollection<Campaign> campaigns, ContactMatchMode matchMode, CancellationToken ct);
}