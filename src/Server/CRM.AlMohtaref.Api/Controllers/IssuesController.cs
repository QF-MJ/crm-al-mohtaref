using CRM.AlMohtaref.Api.Contracts.Features.Issues;
using CRM.AlMohtaref.Api.Contracts.Issues;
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

    [HttpPost]
    public async Task<ActionResult<Guid>> Create([FromBody] CreateIssueRequest request, CancellationToken ct)
    {
        var id = await sender.Send(request.ToCommand(), ct);
        return CreatedAtAction(nameof(GetById), new { id }, id);
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<IActionResult> UpdateStatus([FromRoute] Guid id, [FromBody] UpdateIssueStatusRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(id), ct);
        return NoContent();
    }

    [HttpPatch("{id:guid}/resolution-note")]
    public async Task<IActionResult> UpdateResolutionNote([FromRoute] Guid id, [FromBody] UpdateIssueResolutionNoteRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(id), ct);
        return NoContent();
    }

    [HttpPatch("{id:guid}/escalation-level")]
    public async Task<IActionResult> UpdateEscalationLevel([FromRoute] Guid id, [FromBody] UpdateIssueEscalationLevelRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(id), ct);
        return NoContent();
    }
}
