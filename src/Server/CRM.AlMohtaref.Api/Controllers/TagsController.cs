using CRM.AlMohtaref.Api.Contracts.Features.Tags;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers;

[Route("api/tags")]
[ApiController]
[Authorize]
public sealed class TagsController(ISender sender) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<Guid>> CreateTag([FromBody] CreateTagRequest request, CancellationToken ct)
    {
        Guid tagId = await sender.Send(request.ToCommand(), ct);
        return StatusCode(StatusCodes.Status201Created, tagId);
    }
}
