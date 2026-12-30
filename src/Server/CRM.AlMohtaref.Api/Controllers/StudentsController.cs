using CRM.AlMohtaref.Api.Contracts.Features.Students;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers;

[Route("api/students")]
[ApiController]
[Authorize]
public sealed class StudentsController(ISender sender)
    : ControllerBase
{
    [HttpPut("{studentId:guid}")]
    public async Task<ActionResult> UpdateStudent([FromRoute] Guid studentId, [FromBody] UpdateStudentRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(studentId), ct);
        return NoContent();
    }
}
