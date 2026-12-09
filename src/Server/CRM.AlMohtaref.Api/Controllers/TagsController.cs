using CRM.AlMohtaref.Api.Contracts.Tags;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers;

[ApiController]
[Route("api/tags")]
[Authorize]
public class TagsController(ISender sender) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<Guid>> AddTag([FromBody] AddTagRequest request, CancellationToken ct)
    {
        var tagId = await sender.Send(request.ToCommand(), ct);
        return StatusCode(StatusCodes.Status201Created, tagId);
    }
}
