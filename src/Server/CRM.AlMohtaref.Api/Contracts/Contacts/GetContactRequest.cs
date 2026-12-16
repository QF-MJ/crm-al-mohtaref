using CRM.AlMohtaref.Application.Features.Contacts;

namespace CRM.AlMohtaref.Api.Contracts.Contacts;

public sealed class GetContactRequest
{
    public List<UnifiedProfileSection> Sections { get; set; } = new();

    public GetContactQuery ToQuery(Guid studentId) => new(
        studentId,
        Sections
    );
}
