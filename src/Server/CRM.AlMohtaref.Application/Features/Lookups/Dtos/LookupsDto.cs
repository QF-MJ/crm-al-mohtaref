using System.Text.Json.Serialization;

namespace CRM.AlMohtaref.Application.Features.Lookups.Dtos;

public class LookupsDto {

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public IEnumerable<LookupItemDto>? Departments { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public IEnumerable<LookupItemDto>? Tags { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public IEnumerable<LookupItemDto>? Tracks { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public IEnumerable<LookupItemDto>? Campaigns { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public IEnumerable<LookupItemDto>? Issues { get; set; }

    public IEnumerable<LookupItemDto>? Platforms { get; set; }

    public IEnumerable<LookupFieldDto>? Fields { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public IEnumerable<LookupFieldDto>? Courses { get; set; }


}