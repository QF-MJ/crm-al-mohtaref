using CRM.AlMohtaref.Application.Features.Auth.Login;

namespace CRM.AlMohtaref.Api.Contracts.Features.Auth;

public sealed record LoginRequest(string AccountName, string Password)
{
    public LoginCommand ToCommand() => new(AccountName, Password);
}