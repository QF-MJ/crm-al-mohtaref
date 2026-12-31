using CRM.AlMohtaref.Api.Contracts.Features.Enrollments;
using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers
{
    [Route("api/courses")]
    [ApiController]
    public class CourseController(ISender sender) : ControllerBase
    {
        [HttpPost]
        public async Task<ActionResult<Guid>> CreateCourse([FromBody] CreateCourseRequest request, CancellationToken ct)
        {
            Guid courseId = await sender.Send(request.ToCommand(), ct);
            return CreatedAtAction(nameof(GetCourse), new { id = courseId }, courseId);
        }

        [HttpGet]
        public async Task<ActionResult> GetCourse([FromRoute] Guid id, CancellationToken ct)
        {
            return Ok();
        }
    }
}
