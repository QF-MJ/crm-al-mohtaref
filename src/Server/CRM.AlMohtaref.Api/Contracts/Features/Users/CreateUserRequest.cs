using CRM.AlMohtaref.Application.Features.Users.CreateUser;

namespace CRM.AlMohtaref.Api.Contracts.Features.Users;

public sealed record CreateUserRequest(string AccountName, string FullName, string Email,
    string Password, List<PermissionRequest>? Permissions)
{
    public CreateUserCommand ToCommand() => new(
        Email,
        AccountName,
        FullName,
        Password,
        Permissions?.Select(p => p.ToCommand()).ToList()
    );
}
