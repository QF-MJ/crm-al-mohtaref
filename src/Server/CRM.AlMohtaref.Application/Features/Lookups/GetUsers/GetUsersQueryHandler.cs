using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetUsers;

public sealed class GetUsersQueryHandler(ILookupRepository lookupRepository, ICurrentUserService currentUser)
    : IOwnershipChecker<GetUsersQuery>, IRequestHandler<GetUsersQuery, IEnumerable<LookupItemDto>>
{
    public async Task<IEnumerable<LookupItemDto>> Handle(GetUsersQuery request, CancellationToken cancellationToken)
    {
        if (!await IsOwnerAsync(request))
            throw new ForbiddenException("لا يمكنك عرض المستخدمين التابعين لمدير آخر");

        return await lookupRepository.GetUsersByManagerIdAsync(request.ManagerId, request.DepartmentId, cancellationToken);
    }

    public Task<bool> IsOwnerAsync(GetUsersQuery request, CancellationToken ct = default)
    {
        return Task.FromResult(request.ManagerId == currentUser.UserId);
    }
}
