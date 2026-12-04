using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Issues;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface IIssueRepository : IGetByIdRepository<Issue, Guid>
{
}
