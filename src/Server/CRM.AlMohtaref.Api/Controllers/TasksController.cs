using CRM.AlMohtaref.Api.Contracts.Features.Tasks;
using CRM.AlMohtaref.Application.Features.Tasks.DeleteTask;
using CRM.AlMohtaref.Application.Features.Tasks.Dtos;
using CRM.AlMohtaref.Application.Features.Tasks.GetTask;
using CRM.AlMohtaref.Application.Features.Tasks.GetTaskByCampaignId;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers;

[Route("api/tasks")]
[ApiController]
[Authorize]
public sealed class TasksController(ISender sender) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<TasksPageDto>> GetTasks([FromQuery] GetTasksRequest request, CancellationToken ct)
    {
        return Ok(await sender.Send(request.ToQuery(), ct));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TaskDetailsDto>> GetTask([FromRoute] Guid id, CancellationToken ct)
    {
       return Ok(await sender.Send(new GetTaskQuery(id), ct));
    }

    [HttpGet("by-campaign/{campaignId:guid}")]
    public async Task<ActionResult<TaskDetailsDto>> GetTaskByCampaignId([FromRoute] Guid campaignId, CancellationToken ct)
    {
       return Ok(await sender.Send(new GetTaskByCampaignIdQuery(campaignId), ct));
    }

    [HttpPost]
    public async Task<ActionResult<Guid>> CreateTask([FromBody] CreateTaskRequest request, CancellationToken ct)
    {
        Guid id = await sender.Send(request.ToCommand(), ct);
        return CreatedAtAction(nameof(GetTask), new { id }, id);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateTask([FromRoute] Guid id, [FromBody] UpdateTaskRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(id), ct);
        return NoContent();
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<IActionResult> UpdateTaskStatus([FromRoute] Guid id, [FromBody] UpdateTaskStatusRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(id), ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteTask([FromRoute] Guid id, CancellationToken ct)
    {
        await sender.Send(new DeleteTaskCommand(id), ct);
        return NoContent();
    }

    [HttpPost("distribute")]
    public async Task<ActionResult<DistributeContactsResult>> Distribute([FromBody] DistributeContactsRequest request, CancellationToken ct)
    {
        var result = await sender.Send(request.ToCommand(), ct);
        return Ok(result);
    }
}
