using CRM.AlMohtaref.Application.Features.Campaigns.UpdateContactStatus;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Api.Contracts.Features.Campaigns;

public sealed record UpdateContactStatusRequest(ContactStatus Status)
{
    public UpdateContactStatusCommand ToCommand(Guid id) => new(id, Status);
}
