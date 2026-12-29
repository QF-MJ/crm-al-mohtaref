
using CRM.AlMohtaref.Api.Contracts.Features.Enrollments;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
namespace CRM.AlMohtaref.Api.Controllers
{
    [Route("api/enrollment")]
    [ApiController]
    public class EnrollmentController(ISender sender) : ControllerBase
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
