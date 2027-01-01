using CRM.AlMohtaref.Application.Features.Tasks.DistributeContacts;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Api.Contracts.Features.Tasks;

public sealed record DistributeContactsRequest(
    string Title,
    string? Description,
    TaskType Type,
    int ContactsPerTask,
    List<Guid> AssignedToUserIds,
    List<TaskTimeSlotRequestItem> TimeSlots,
    Guid CampaignId,
    Guid? TrackId = null,
    LeadStatus? LeadStatus = null,
    ContactStatus? ContactStatus = null,
    PaymentStatus? PaymentStatus = null,
    List<Guid>? TagIds = null
)
{
    public DistributeContactsCommand ToCommand() => new(
        Title,
        Description,
        Type,
        ContactsPerTask,
        AssignedToUserIds,
        TimeSlots.Select(s => s.ToCommand()).ToList(),
        CampaignId,
        TrackId,
        LeadStatus,
        ContactStatus,
        PaymentStatus,
        TagIds
    );
}
