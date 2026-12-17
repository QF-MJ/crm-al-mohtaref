using CRM.AlMohtaref.Application.Features.Users.UpdateUser;

namespace CRM.AlMohtaref.Api.Contracts.Features.Users;

public sealed record UpdateUserRequest(string AccountName, string FullName, string Email,
    bool? IsActive, List<PermissionRequest>? Permissions)
{
    public UpdateUserCommand ToCommand(Guid id) => new(
        id,
        AccountName,
        FullName,
        Email,
        IsActive,
        Permissions?.Select(p => p.ToCommand()).ToList()
    );
}
