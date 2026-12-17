namespace CRM.AlMohtaref.Application.Interfaces.Common;

public interface IAddRepository<in TEntity> where TEntity : class
{
    void Add(TEntity entity);
}
