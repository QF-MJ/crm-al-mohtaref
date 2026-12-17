using CRM.AlMohtaref.Application.Features.Contacts.GetContact;

namespace CRM.AlMohtaref.Api.Contracts.Features.Contacts;

public sealed class GetContactRequest
{
    public List<UnifiedProfileSection> Sections { get; set; } = new();

    public GetContactQuery ToQuery(Guid studentId) => new(
        studentId,
        Sections
    );
}
