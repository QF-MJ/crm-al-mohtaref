using CRM.AlMohtaref.Api.Contracts.Features.Issues;
using CRM.AlMohtaref.Application.Features.Issues.Dtos;
using CRM.AlMohtaref.Application.Features.Issues.GetIssue;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers;

[Route("api/issues")]
[ApiController]
[Authorize]
public class IssuesController(ISender sender)
    : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IssuesPageDto>> GetIssues([FromQuery] GetIssuesRequest request, CancellationToken ct)
    {
        return Ok(await sender.Send(request.ToQuery(), ct));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<IssueDetailsDto>> GetById([FromRoute] Guid id, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new GetIssueQuery(id), cancellationToken);
        return Ok(result);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update([FromRoute] Guid id, [FromBody] UpdateIssueRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(id), ct);
        return NoContent();
    }

}
