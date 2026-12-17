namespace CRM.AlMohtaref.Application.Interfaces.Common;

public interface IDeleteByIdRepository<in TEntity, in TKey> where TEntity : class
{
    Task DeleteByIdAsync(TKey id, CancellationToken ct = default);
}
