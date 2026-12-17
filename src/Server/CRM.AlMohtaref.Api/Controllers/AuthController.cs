using CRM.AlMohtaref.Api.Contracts.Features.Auth;
using CRM.AlMohtaref.Application.Features.Auth.Login;
using CRM.AlMohtaref.Application.Features.Auth.RefreshToken;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using LoginRequest = CRM.AlMohtaref.Api.Contracts.Features.Auth.LoginRequest;
using ResetPasswordRequest = CRM.AlMohtaref.Api.Contracts.Features.Auth.ResetPasswordRequest;

namespace CRM.AlMohtaref.Api.Controllers;

[Route("api/auth")]
[ApiController]
public sealed class AuthController(ISender sender) 
    : ControllerBase
{

    [HttpPost("login")]
    [EnableRateLimiting("LoginPolicy")]
    public async Task<ActionResult<LoginDto>> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        return Ok(await sender.Send(request.ToCommand(), ct));
    }

    [HttpPost("refresh")]
    [EnableRateLimiting("RefreshPolicy")]
    public async Task<ActionResult<RefreshTokenDto>> Refresh([FromBody] RefreshTokenRequest request, CancellationToken ct)
    {
        return Ok(await sender.Send(request.ToCommand(), ct));
    }

    [Authorize]
    [HttpPost("logout")]
    [EnableRateLimiting("GeneralPolicy")]
    public async Task<ActionResult> Logout([FromBody] LogoutRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(), ct);
        return NoContent();
    }

    [Authorize]
    [HttpPost("reset-password")]
    public async Task<ActionResult> ResetPassword([FromBody] ResetPasswordRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(), ct);
        return NoContent();
    }

}
