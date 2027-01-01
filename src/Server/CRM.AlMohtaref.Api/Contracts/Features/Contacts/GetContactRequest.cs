using CRM.AlMohtaref.Application.Features.Contacts.GetContact;

namespace CRM.AlMohtaref.Api.Contracts.Features.Contacts;

public sealed class GetContactRequest
{
    public Guid? ContactId { get; set; }
    public Guid? StudentId { get; set; }
    public List<UnifiedProfileSection> Sections { get; set; } = new();

    public GetContactQuery ToQuery() => new(
        ContactId,
        StudentId,
        Sections
    );
}
