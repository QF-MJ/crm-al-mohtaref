using CRM.AlMohtaref.Api.Contracts.Common;
using CRM.AlMohtaref.Application.Features.Contacts.GetContacts;
using CRM.AlMohtaref.Domain.Entities.Campaigns;

namespace CRM.AlMohtaref.Api.Contracts.Features.Contacts;

public sealed record GetContactsRequest(Guid? CampaignId = null, Guid? TrackId = null, LeadStatus? LeadStatus = null,
    List<Guid>? TagIds = null, string? StudentName = null, string? ContactName = null, string? PhoneNumber = null)
    : PagedRequest
{
    public GetContactsQuery ToQuery() => new(
        PageNumber,
        CampaignId,
        TrackId,
        LeadStatus,
        TagIds,
        StudentName,
        ContactName,
        PhoneNumber
    );
}
