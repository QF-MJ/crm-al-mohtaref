using CRM.AlMohtaref.Api.Contracts.Questions;
using CRM.AlMohtaref.Application.Features.Sheets.GetSheet;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers;

[Route("api/sheets")]
[ApiController]
[Authorize]
public class SheetsController(ISender sender) : ControllerBase
{
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetSheet(Guid id, CancellationToken ct)
    {
        var result = await sender.Send(new GetSheetQuery(id), ct);
        return Ok(result);
    }

    [HttpPut("{sheetId:guid}/questions/{questionId:guid}")]
    public async Task<IActionResult> UpdateQuestion(Guid sheetId, Guid questionId, [FromBody] UpdateQuestionRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(sheetId, questionId), ct);
        return NoContent();
    }
}
