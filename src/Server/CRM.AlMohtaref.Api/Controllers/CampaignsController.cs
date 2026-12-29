using CRM.AlMohtaref.Api.Contracts.Features.Campaigns;
using CRM.AlMohtaref.Application.Features.Campaigns.Dtos;
using CRM.AlMohtaref.Application.Features.Campaigns.GetCampaign;
using CRM.AlMohtaref.Application.Features.Campaigns.SyncSheets;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers;

[Route("api/campaigns")]
[ApiController]
[Authorize]
public sealed class CampaignsController(ISender sender) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<Guid>> CreateCampaign([FromBody] CreateCampaignRequest request, CancellationToken ct)
    {
        Guid campaignId = await sender.Send(request.ToCommand(), ct);
        return CreatedAtAction(nameof(GetCampaign), new { id = campaignId }, campaignId);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<CampaignDto>> GetCampaign([FromRoute] Guid id, CancellationToken ct)
    {
       return Ok(await sender.Send(new GetCampaignQuery(id), ct));
    }

    [HttpGet]
    public async Task<ActionResult<List<CampaignListItemDto>>> GetCampaigns([FromQuery] GetCampaignsRequest request, CancellationToken ct)
    {
       return Ok(await sender.Send(request.ToQuery(), ct));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateCampaign([FromRoute] Guid id, [FromBody] UpdateCampaignRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(id), ct);
        return NoContent();
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<IActionResult> UpdateCampaignStatus([FromRoute] Guid id, [FromBody] UpdateCampaignStatusRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(id), ct);
        return NoContent();
    }

    [HttpPatch("{id:guid}/spreadsheet")]
    public async Task<IActionResult> UpdateSpreadsheet([FromRoute] Guid id, [FromBody] UpdateSpreadsheetRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(id), ct);
        return NoContent();
    }

    [HttpPatch("leads/{id:guid}/status")]
    public async Task<IActionResult> UpdateLeadStatus([FromRoute] Guid id, [FromBody] UpdateLeadStatusRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(id), ct);
        return NoContent();
    }

    [HttpPatch("leads/{id:guid}/contact-status")]
    public async Task<IActionResult> UpdateContactStatus([FromRoute] Guid id, [FromBody] UpdateContactStatusRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(id), ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/sheets/sync")]
    public async Task<IActionResult> SyncSheets([FromRoute] Guid id, CancellationToken ct)
    {
        await sender.Send(new SyncSheetsCommand(id), ct);
        return NoContent();
    }
}
