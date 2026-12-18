using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Issues.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Issues.GetIssues;

public sealed class GetIssuesQueryHandler(IIssueRepository issueRepository, IUserRepository userRepository, ICurrentUserService currentUser) 
    : IOwnershipChecker<GetIssuesQuery>, IRequestHandler<GetIssuesQuery, IssuesPageDto>
{
    public async Task<IssuesPageDto> Handle(GetIssuesQuery query, CancellationToken ct)
    {
        if (query.AssignedToUserId.HasValue && !await userRepository.ExistsAsync(query.AssignedToUserId.Value, ct))
        {
            throw new NotFoundException($"المستخدم بالمعرف \"{query.AssignedToUserId}\" غير موجود");
        }

        if (!await IsOwnerAsync(query, ct))
        {
            throw new ForbiddenException("لا تملك صلاحيات عرض هذه المشاكل");
        }

        return await issueRepository.SearchAsync(query, ct);
    }

    public Task<bool> IsOwnerAsync(GetIssuesQuery query, CancellationToken ct = default)
    {
      return Task.FromResult(
        currentUser.IsAdministrationManager()
        || currentUser.IsDepartmentManager("خدمة العملاء")
        || (query.AssignedToUserId.HasValue && currentUser.UserId == query.AssignedToUserId)
        || (query.CreatedByUserId.HasValue && currentUser.UserId == query.CreatedByUserId));
    }
}
