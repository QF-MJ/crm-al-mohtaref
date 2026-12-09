using CRM.AlMohtaref.Application.Features.Tags.AddTag;

namespace CRM.AlMohtaref.Api.Contracts.Tags;

public record AddTagRequest(string Name)
{
    public AddTagCommand ToCommand() => new(Name);
}
