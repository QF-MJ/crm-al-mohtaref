using CRM.AlMohtaref.Application.Features.Issues.Dtos;
using CRM.AlMohtaref.Application.Features.Issues.GetIssues;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Issues;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface IIssueRepository :
    IAddRepository<Issue>,
    IGetByIdRepository<Issue, Guid>,
    ISearchRepository<GetIssuesQuery, IssuesPageDto>,
    IGetDetailRepository<IssueDetailsDto, Guid>
{
}
