using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Students;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface IStudentRepository
    : IGetByIdRepository<Student, Guid>
{
}
