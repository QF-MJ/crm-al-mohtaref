using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Features.Sheets.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Forms;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface ISheetRepository :
    IAddRepository<Sheet>,
    IGetDetailRepository<SheetDetailsDto, Guid>
{
    Task<Dictionary<Guid, List<QuestionMappingDto>>> GetMappingsBySheetIdsAsync(IEnumerable<Guid> sheetIds, CancellationToken ct = default);
}
