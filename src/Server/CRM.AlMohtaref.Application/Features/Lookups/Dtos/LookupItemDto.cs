using System.Text.Json.Serialization;

namespace CRM.AlMohtaref.Application.Features.Lookups.Dtos;

public sealed record LookupItemDto(
    Guid Id,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    string? Name = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] 
    string? Title = null
);
