using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Issues.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Issues.GetIssue;

public sealed class GetIssueQueryHandler(IIssueRepository issueRepository, ICurrentUserService currentUser)
    : IOwnershipChecker<IssueDetailsDto>, IRequestHandler<GetIssueQuery, IssueDetailsDto>
{
    public async Task<IssueDetailsDto> Handle(GetIssueQuery query, CancellationToken ct)
    {
        var issue = await issueRepository.GetDetailAsync(query.Id, ct);

        if (issue == null)
        {
            throw new NotFoundException($"المشكلة بالمعرف \"{query.Id}\" غير موجودة");
        }

        if (!await IsOwnerAsync(issue, ct))
        {
            throw new ForbiddenException($"لا تملك صلاحيات عرض مشاكل المستخدم بالمعرف \"{issue.AssignedToUserId}\"");
        }

        return issue;
    }

    public Task<bool> IsOwnerAsync(IssueDetailsDto issue, CancellationToken ct = default)
    {
        if (issue.AssignedToUserId == currentUser.UserId || issue.CreatedByUserId == currentUser.UserId)
            return Task.FromResult(true);

        if (currentUser.Permissions == null)
            return Task.FromResult(false);

        var isAuthorized = currentUser.IsAdministrationManager()
            || currentUser.IsDepartmentManager("خدمة العملاء");

        return Task.FromResult(isAuthorized);
    }

}
