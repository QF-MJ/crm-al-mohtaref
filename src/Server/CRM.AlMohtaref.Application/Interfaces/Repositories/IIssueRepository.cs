using CRM.AlMohtaref.Application.Features.Issues.Dtos;
using CRM.AlMohtaref.Application.Features.Issues.GetIssues;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Issues;
using static CRM.AlMohtaref.Application.Interfaces.Repositories.IIssueRepository;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface IIssueRepository :
    IAddRepository<Issue>,
    IGetByIdRepository<IssueWithAssignee, Guid>,
    ISearchRepository<GetIssuesQuery, IssuesPageDto>,
    IGetDetailRepository<IssueDetailsDto, Guid>
{
   record IssueWithAssignee(Issue Issue, Guid? AssignedUserId);
}
