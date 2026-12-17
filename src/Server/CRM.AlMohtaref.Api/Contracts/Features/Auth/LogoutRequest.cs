using CRM.AlMohtaref.Application.Features.Auth.Logout;

namespace CRM.AlMohtaref.Api.Contracts.Features.Auth;


public sealed record LogoutRequest(string RefreshToken)
{
    public LogoutCommand ToCommand() => new(RefreshToken);
}
