using CRM.AlMohtaref.Application.Features.Tags.AddTag;

namespace CRM.AlMohtaref.Api.Contracts.Features.Tags;

public sealed record CreateTagRequest(string Name)
{
    public CreateTagCommand ToCommand() => new(Name);
}
