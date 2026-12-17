using CRM.AlMohtaref.Api.Contracts.Features.Questions;
using CRM.AlMohtaref.Application.Features.Sheets.Dtos;
using CRM.AlMohtaref.Application.Features.Sheets.GetSheet;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers;

[Route("api/sheets")]
[ApiController]
[Authorize]
public sealed class SheetsController(ISender sender) : ControllerBase
{
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<SheetDetailsDto>> GetSheet([FromRoute] Guid id, CancellationToken ct)
    {
       return Ok(await sender.Send(new GetSheetQuery(id), ct));
    }

    [HttpPut("{sheetId:guid}/questions/{questionId:guid}")]
    public async Task<IActionResult> UpdateQuestion([FromRoute] Guid sheetId, [FromRoute] Guid questionId, [FromBody] UpdateQuestionRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(sheetId, questionId), ct);
        return NoContent();
    }
}
