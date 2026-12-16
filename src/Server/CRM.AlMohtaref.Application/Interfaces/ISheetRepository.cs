using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Features.Sheets.Dtos;
using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface ISheetRepository
{
    Task<SheetDetailsDto?> GetDetailAsync(Guid id, CancellationToken ct = default);

    Task<Dictionary<Guid, List<QuestionMappingDto>>> GetMappingsBySheetIdsAsync(IEnumerable<Guid> sheetIds, CancellationToken ct = default);

    void Add(Sheet sheet);
}