using CRM.AlMohtaref.Api.Contracts.Common;
using CRM.AlMohtaref.Application.Features.Users;
using CRM.AlMohtaref.Domain.Entities.Users;

namespace CRM.AlMohtaref.Api.Contracts.Features.Users;

public sealed record GetUsersRequest(string? Name = null, string? AccountName = null, string? Email = null,
    bool? IsActive = null, Role? Role = null, Guid? DepartmentId = null)
    : PagedRequest
{
    public GetUsersQuery ToQuery() => new(
        PageNumber,
        Name,
        AccountName,
        Email,
        IsActive,
        Role,
        DepartmentId
    );
}
