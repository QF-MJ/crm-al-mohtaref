using CRM.AlMohtaref.Api.Contracts.Features.Lookups;
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Features.Lookups.GetLookups;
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
    public async Task<ActionResult<LookupsDto>> GetLookups(CancellationToken ct)
    {
        return Ok(await sender.Send(new GetLookupsQuery(), ct));
    }

    [HttpGet("managers/{managerId:guid}/users")]
    public async Task<ActionResult<IEnumerable<LookupItemDto>>> GetUsers([FromRoute] Guid managerId, [FromQuery] Guid? departmentId, CancellationToken ct)
    {
        return Ok(await sender.Send(new GetUsersQuery(managerId, departmentId), ct));
    }


    [HttpGet("campaigns/{campaignId:guid}/courses")]
    public async Task<ActionResult<IEnumerable<LookupCourseDto>>> GetCourses([FromRoute] Guid campaignId, CancellationToken ct)
    {
        return Ok(await sender.Send(new GetCoursesQuery(campaignId), ct));
    }

    [HttpGet("tags")]
    public async Task<ActionResult<LookupPageDto>> GetTags([FromQuery] GetTagsRequest request, CancellationToken ct)
    {
        var result = await sender.Send(request.ToQuery(), ct);
        return Ok(result);
    }

    [HttpGet("campaigns")]
    public async Task<ActionResult<LookupPageDto>> GetCampaigns([FromQuery] GetCampaignsRequest request, CancellationToken ct)
    {
        var result = await sender.Send(request.ToQuery(), ct);
        return Ok(result);
    }

}