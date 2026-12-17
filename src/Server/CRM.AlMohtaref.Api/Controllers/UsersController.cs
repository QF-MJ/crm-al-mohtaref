using CRM.AlMohtaref.Api.Contracts.Features.Users;
using CRM.AlMohtaref.Application.Features.Users.Dtos;
using CRM.AlMohtaref.Application.Features.Users.GetUser;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers;

[Route("api/users")]
[ApiController]
[Authorize]
public sealed class UsersController(ISender sender) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<Guid>> CreateUser([FromBody] CreateUserRequest request, CancellationToken ct)
    {
        Guid userId = await sender.Send(request.ToCommand(), ct);
        return CreatedAtAction(nameof(GetUser), new { id = userId }, userId);
    }

    [HttpGet]
    public async Task<ActionResult<UsersPageDto>> GetUsers([FromQuery] GetUsersRequest request, CancellationToken ct)
    {
       return Ok(await sender.Send(request.ToQuery(), ct));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<UserDetailDto>> GetUser([FromRoute] Guid id, CancellationToken ct)
    {
        return Ok(await sender.Send(new GetUserQuery(id), ct));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateUser([FromRoute] Guid id, [FromBody] UpdateUserRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(id), ct);
        return NoContent();
    }
}
