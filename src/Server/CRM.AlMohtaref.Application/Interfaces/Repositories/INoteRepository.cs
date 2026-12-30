using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Contacts;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface INoteRepository 
    : IGetByIdRepository<Note, Guid>, IAddRepository<Note>
{
}
