namespace CRM.AlMohtaref.Application.Interfaces;

public interface ITagRepository
{
    Task<bool> AllExistAsync(IReadOnlyCollection<Guid>? tagIds, CancellationToken ct);
}