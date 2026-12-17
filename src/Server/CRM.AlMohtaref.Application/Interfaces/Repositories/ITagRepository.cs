using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Tags;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface ITagRepository : IAddRepository<Tag>
{
    Task<bool> AllExistAsync(IReadOnlyCollection<Guid>? tagIds, CancellationToken ct = default);

    Task<bool> ExistsAsync(string name, CancellationToken ct = default);
}
