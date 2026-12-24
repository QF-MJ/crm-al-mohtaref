using CRM.AlMohtaref.Api.Contracts.Features.Contacts;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRM.AlMohtaref.Api.Controllers;

[Route("api/contacts")]
[ApiController]
[Authorize]
public sealed class ContactsController(ISender sender)
    : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<ContactsPageDto>> GetContacts([FromQuery] GetContactsRequest request, CancellationToken ct)
    {
        return await sender.Send(request.ToQuery(), ct);
    }

    [HttpGet("by-student/{studentId:guid}")]
    public async Task<ActionResult<ContactDetailDto>> GetContact([FromRoute] Guid studentId, [FromQuery] GetContactRequest request, CancellationToken ct)
    {
        return Ok(await sender.Send(request.ToQuery(studentId), ct));
    }

    [HttpPost("{contactId:guid}/notes")]
    public async Task<ActionResult<Guid>> CreateNote([FromRoute] Guid contactId, [FromBody] CreateNoteRequest request, CancellationToken ct)
    {
        var noteId = await sender.Send(request.ToCommand(contactId), ct);
        return Ok(noteId);
    }

    [HttpPut("notes/{noteId:guid}")]
    public async Task<IActionResult> UpdateNote([FromRoute] Guid noteId, [FromBody] UpdateNoteRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(noteId), ct);
        return NoContent();
    }


    [HttpPut("{contactId:guid}")]
    public async Task<ActionResult> UpdateContact([FromRoute] Guid contactId, [FromBody] UpdateContactRequest request, CancellationToken ct)
    {
        await sender.Send(request.ToCommand(contactId), ct);
        return NoContent();

    }

    [HttpPost("import")]
    public async Task<ActionResult<ImportContactsResultDto>> ImportContacts([FromQuery] Guid? campaignId, CancellationToken ct)
    {
        var command = new ImportContactsCommand(campaignId);
        return Ok(await sender.Send(command, ct));
    }

}