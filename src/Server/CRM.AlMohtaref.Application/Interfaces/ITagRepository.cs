using CRM.AlMohtaref.Domain.Entities.Contacts;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface ITagRepository
{
    Task<bool> AllExistAsync(IReadOnlyCollection<Guid>? tagIds, CancellationToken ct);
    
    Task<bool> ExistsAsync(string name, CancellationToken ct = default);

    void Add(Tag tag);
}
