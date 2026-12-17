using CRM.AlMohtaref.Application.Features.Users;
using CRM.AlMohtaref.Domain.Entities.Users;

namespace CRM.AlMohtaref.Api.Contracts.Features.Users;

public sealed record PermissionRequest(Role Role, Guid DepartmentId)
{
    public PermissionCommand ToCommand() => new(Role, DepartmentId);
}
