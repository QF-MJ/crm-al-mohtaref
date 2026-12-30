using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Notes.UpdateNote;

public record UpdateNoteCommand(
    Guid Id,
    string Text,
    NoteSource Source
) : IRequest;
