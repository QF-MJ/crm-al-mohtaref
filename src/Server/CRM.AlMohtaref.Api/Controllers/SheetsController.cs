using CRM.AlMohtaref.Api.Contracts.Questions;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

[Route("api/sheets")]
[ApiController]
[Authorize]
public class SheetsController(ISender sender) : ControllerBase
{
    [HttpPut("{sheetId:guid}/questions/{questionId:guid}")]
    public async Task<IActionResult> UpdateQuestion(Guid sheetId, Guid questionId, [FromBody] UpdateQuestionRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(sheetId, questionId), ct);
        return NoContent();
    }
}
