
using CRM.AlMohtaref.Api.Contracts.Features.Contacts;
using CRM.AlMohtaref.Api.Contracts.Features.Courses;
using CRM.AlMohtaref.Api.Contracts.Features.Enrollments;
using CRM.AlMohtaref.Application.Features.Courses.Dtos;
using CRM.AlMohtaref.Application.Features.Courses.GetCoursesPage;
using CRM.AlMohtaref.Application.Features.Courses.GetDeateldCourse;
using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers
{
    [Route("api/courses")]
    [ApiController]
    public class CoursesController(ISender sender) : ControllerBase
    {
        [HttpPost]
        public async Task<ActionResult<Guid>> CreateCourse([FromBody] CreateCourseRequest request, CancellationToken ct)
        {
            Guid courseId = await sender.Send(request.ToCommand(), ct);
            return CreatedAtAction(nameof(GetCourse), new { id = courseId }, courseId);
        }

        [HttpPut("{courseId:guid}")]
        public async Task<ActionResult> UpdateCourse([FromRoute] Guid courseId, [FromBody] UpdateCourseRequest request, CancellationToken ct)
        {
            await sender.Send(request.ToCommand(courseId), ct);
            return NoContent();

        }

        [HttpGet("{id:guid}")]
        public async Task<ActionResult> GetCourse([FromRoute] Guid id, CancellationToken ct)
        {
            return Ok(await sender.Send(new GetDeatildCourseQuery(id), ct));
        }

        [HttpGet]
        public async Task<ActionResult<CoursePageDto>> GetCoursesPage([FromQuery] GetCoursesRequest request, CancellationToken ct)
        {
            return Ok(await sender.Send(request.ToQuery(), ct));
        }
    }
}
