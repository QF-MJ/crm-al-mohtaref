using CRM.AlMohtaref.Api.Contracts.Campaigns;
using CRM.AlMohtaref.Api.Contracts.Questions;
using CRM.AlMohtaref.Application.Features.Campaigns.Dtos;
using CRM.AlMohtaref.Application.Features.Campaigns.GetCampaign;
using CRM.AlMohtaref.Application.Features.Campaigns.SyncSheets;
using CRM.AlMohtaref.Application.Features.Users;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Components.Forms;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers
{
    [Route("api/campaigns")]
    [ApiController]
    [Authorize]
    public class CampaignsController(ISender sender)
        : ControllerBase
    {


        [HttpPost]
        public async Task<ActionResult<Guid>> CreateCampaign([FromBody] CreateCampaignRequest request, CancellationToken ct)
        {
            var command = request.ToCommand();
            var campaignId = await sender.Send(command, ct);
            return CreatedAtAction(nameof(GetCampaign), new { id = campaignId }, campaignId);
        }

        [HttpGet("{id:Guid}")]
        public async Task<ActionResult<CampaignDto>> GetCampaign(Guid id, CancellationToken ct)
        {
            return Ok(await sender.Send(new GetCampaignQuery(id), ct));
        }

        [HttpGet]
        public async Task<ActionResult<List<CampaignListItemDto>>> GetCampaigns([FromQuery]GetCampaignsRequest request , CancellationToken ct)
        {
            return Ok(await sender.Send( request.ToQuery(), ct));
        }

        [HttpPut("{id:Guid}")]
        public async Task<IActionResult> UpadteCampaign(Guid id, [FromBody] UpdateCampaignRequest request, CancellationToken ct)
        {
            await sender.Send(request.ToCommand(id), ct);

            return NoContent();
        }

        [HttpPatch("{id:guid}/status")]
        public async Task<IActionResult> UpdateCampaignStatus(Guid id, [FromBody] UpdateCampaignStatusRequest request, CancellationToken ct)
        {
            await sender.Send(request.ToCommand(id), ct);

            return NoContent();
        }

        [HttpPatch("{id:guid}/spreadsheet")]
        public async Task<IActionResult> UpdateSpreatsheet(Guid id, [FromBody] UpdateSpreadsheetRequest request, CancellationToken ct)
        {
            await sender.Send(request.ToCommand(id), ct);

            return NoContent();
        }

        [HttpPatch("leads/{id:guid}/status")]
        public async Task<IActionResult> UpdateLeadStatus(Guid id, [FromBody] UpdateLeadStatusRequest request, CancellationToken ct)
        {
            await sender.Send(request.ToCommand(id), ct);
            return NoContent();
        }

        [HttpPost("{id:guid}/sheets/sync")]
        public async Task<IActionResult> SyncSheets(Guid id, CancellationToken ct)
        {
            await sender.Send(new SyncSheetsCommand(id), ct);

            return NoContent();
        }

    }
}