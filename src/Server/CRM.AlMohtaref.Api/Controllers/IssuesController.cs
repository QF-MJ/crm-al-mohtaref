using CRM.AlMohtaref.Api.Contracts.Features.Issues;
using CRM.AlMohtaref.Application.Features.Issues.Dtos;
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

}
