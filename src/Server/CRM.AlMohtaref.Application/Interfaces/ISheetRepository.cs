using CRM.AlMohtaref.Application.Features.Sheets.Dtos;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface ISheetRepository
{
    Task<SheetDetailsDto?> GetDetailAsync(Guid id, CancellationToken ct = default);

    Task<bool> ExistsAsync(Guid id, string title, CancellationToken ct = default);
}
