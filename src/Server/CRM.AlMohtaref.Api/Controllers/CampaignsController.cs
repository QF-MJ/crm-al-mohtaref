using CRM.AlMohtaref.Api.Contracts.Campaigns;
using CRM.AlMohtaref.Api.Contracts.Questions;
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
        public async Task<ActionResult<object>> GetCampaign(Guid id, CancellationToken ct)
        {
            return Ok();
        }


        [HttpPut("{id:Guid}")]
        public async Task<IActionResult> UpadteCampaign(Guid id, [FromBody] UpdateCampaignRequest request, CancellationToken ct)
        {
            await sender.Send(request.ToCommand(id), ct);

            return NoContent();
        }

        [HttpPut("{id:Guid}/questions/{questionId:Guid}")]
        public async Task<IActionResult> UpdateQuestion(Guid id, Guid questionId, [FromBody] UpdateQuestionRequest request, CancellationToken ct)
        {
            await sender.Send(request.ToCommand(id, questionId), ct);

            return NoContent();
        }

        [HttpPatch("leads/{id:guid}/status")]
        public async Task<IActionResult> UpdateLeadStatus(Guid id, [FromBody] UpdateLeadStatusRequest request, CancellationToken ct)
        {
            await sender.Send(request.ToCommand(id), ct);
            return NoContent();
        }

    }
}