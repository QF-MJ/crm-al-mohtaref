using CRM.AlMohtaref.Application.Features.Tags.AddTag;

namespace CRM.AlMohtaref.Api.Contracts.Features.Tags;

public sealed record AddTagRequest(string Name)
{
    public AddTagCommand ToCommand() => new(Name);
}
