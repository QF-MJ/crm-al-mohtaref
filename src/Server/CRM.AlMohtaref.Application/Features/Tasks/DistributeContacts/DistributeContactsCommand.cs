using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Features.Tasks.Dtos;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Tasks.DistributeContacts;

[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
public record DistributeContactsCommand(
    string Title,
    string? Description,
    TaskType Type,
    int ContactsPerTask,
    List<Guid> AssignedToUserIds,
    List<TaskTimeSlotCommand> TimeSlots,
    Guid CampaignId,
    Guid? TrackId = null,
    LeadStatus? LeadStatus = null,
    ContactStatus? ContactStatus = null,
    PaymentStatus? PaymentStatus = null,
    List<Guid>? TagIds = null
) : IRequest<DistributeContactsResult>;
