using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Notes.CreateNote;

[AuthorizePermissions(Role = Role.Employee, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Employee, Department = "خدمة العملاء")]
[AuthorizePermissions(Role = Role.Manager, Department = "خدمة العملاء")]
[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]

public sealed record CreateNoteCommand(
    Guid ContactId,
    string Text,
    NoteSource Source
) : IRequest<Guid>;
