using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Issues;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Issues.CreateIssue;
public sealed class CreateIssueCommandHandler(IIssueRepository issueRepository, IUnitOfWork unitOfWork,
    ICurrentUserService currentUser)
    : IRequestHandler<CreateIssueCommand, Guid>
{
    public async Task<Guid> Handle(CreateIssueCommand request, CancellationToken cancellationToken)
    {
        var issue = Issue.Create(request.Title, request.Description, currentUser.UserId!.Value);

        issueRepository.Add(issue);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return issue.Id;
    }
}