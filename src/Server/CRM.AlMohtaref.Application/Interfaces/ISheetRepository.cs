using CRM.AlMohtaref.Application.Features.Sheets.Dtos;
using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface ISheetRepository
{
    Task<SheetDetailsDto?> GetDetailAsync(Guid id, CancellationToken ct = default);

    void Add(Sheet sheet);
}
