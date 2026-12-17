using CRM.AlMohtaref.Application.Features.Auth.RefreshToken;

namespace CRM.AlMohtaref.Api.Contracts.Features.Auth;

public sealed record RefreshTokenRequest(string RefreshToken)
{
    public RefreshTokenCommand ToCommand() => new(RefreshToken);
}

