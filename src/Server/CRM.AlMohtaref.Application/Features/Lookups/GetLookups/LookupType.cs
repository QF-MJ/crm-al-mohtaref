using System.Text.Json.Serialization;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetLookups;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum LookupType
{
    Departments,
    Tracks,
    Tags,
    Issues,
    Campaigns,
    Platforms,
    Fields
}
