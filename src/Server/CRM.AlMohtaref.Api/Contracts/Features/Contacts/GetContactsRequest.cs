using CRM.AlMohtaref.Api.Contracts.Common;
using CRM.AlMohtaref.Application.Features.Contacts.GetContacts;
using CRM.AlMohtaref.Domain.Enums;

public sealed record GetContactsRequest(
    Guid? CampaignId = null,
    Guid? TrackId = null,
    LeadStatus? LeadStatus = null,
    ContactStatus? ContactStatus = null,
    PaymentStatus? PaymentStatus = null,
    List<Guid>? TagIds = null,
    string? StudentName = null,
    string? ContactName = null,
    string? PhoneNumber = null
) : PagedRequest
{
    public GetContactsQuery ToQuery() => new(
        PageNumber,
        CampaignId,
        TrackId,
        LeadStatus,
        ContactStatus,
        PaymentStatus,
        TagIds,
        StudentName,
        ContactName,
        PhoneNumber
    );
}
