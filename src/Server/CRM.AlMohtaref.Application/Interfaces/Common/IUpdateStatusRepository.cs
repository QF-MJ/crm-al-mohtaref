namespace CRM.AlMohtaref.Application.Interfaces.Common;

public interface IUpdateStatusRepository<TEntity, in TKey, in TStatus>
    where TEntity : class
    where TStatus : Enum
{
    Task UpdateStatusAsync(TKey id, TStatus status, CancellationToken ct = default);
}
