using CRM.AlMohtaref.Api.Contracts.Features.Enrollments;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers
{
    [Route("api/enrollment")]
    [ApiController]
    public class EnrollmentsController(ISender sender) : ControllerBase
    {
        [HttpPost]
        public async Task<ActionResult<Guid>> CreateEnrollment([FromBody] CreateEnrollmentRequest request, CancellationToken ct)
        {
            Guid enrollmentId = await sender.Send(request.ToCommand(), ct);
            return CreatedAtAction(nameof(GetEnrollment), new { id = enrollmentId }, enrollmentId);
        }

        [HttpGet("{id:guid}")]
        public async Task<ActionResult> GetEnrollment([FromRoute] Guid id, CancellationToken ct)
        {
            return Ok();
        }
    }
}
