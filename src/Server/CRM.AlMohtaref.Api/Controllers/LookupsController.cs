using CRM.AlMohtaref.Api.Contracts.Features.Lookups;
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Features.Lookups.GetUsers;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers;

[Route("api/lookups")]
[ApiController]
[Authorize]
public sealed class LookupsController(ISender sender)
    : ControllerBase
{

    [HttpGet]
    public async Task<ActionResult<LookupsDto>> GetLookups([FromQuery] GetLookupsRequest request, CancellationToken ct)
    {
        return Ok(await sender.Send(request.ToQuery(), ct));
    }

    [HttpGet("managers/{managerId:guid}/users")]
    public async Task<ActionResult<IEnumerable<LookupItemDto>>> GetUsers([FromRoute] Guid managerId, CancellationToken ct)
    {
        return Ok(await sender.Send(new GetUsersQuery(managerId), ct));
    }

    [HttpGet("campaigns/{campaignId:guid}/courses")]
    public async Task<ActionResult<IEnumerable<LookupCourseDto>>> GetCourses([FromRoute] Guid campaignId, CancellationToken ct)
    {
        return Ok(await sender.Send(new GetCoursesQuery(campaignId), ct));
    }

}