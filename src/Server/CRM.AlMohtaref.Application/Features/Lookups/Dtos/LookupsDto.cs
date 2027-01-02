using System.Text.Json.Serialization;

namespace CRM.AlMohtaref.Application.Features.Lookups.Dtos;

public class LookupsDto
{
    public IEnumerable<LookupItemDto> Departments { get; set; } = [];

    public IEnumerable<LookupItemDto> Tracks { get; set; } = [];

    public IEnumerable<LookupItemDto> Platforms { get; set; } = [];

    public IEnumerable<LookupFieldDto> Fields { get; set; } = [];

   
    // Enums
    public IEnumerable<EnumItemDto> CampaignStatuses { get; set; } = [];

    public IEnumerable<EnumItemDto> ContactStatuses { get; set; } = [];

    public IEnumerable<EnumItemDto> IssueEscalationLevels { get; set; } = [];

    public IEnumerable<EnumItemDto> IssueStatuses { get; set; } = [];

    public IEnumerable<EnumItemDto> IssueTypes { get; set; } = [];

    public IEnumerable<EnumItemDto> LeadStatuses { get; set; } = [];

    public IEnumerable<EnumItemDto> NoteSources { get; set; } = [];

    public IEnumerable<EnumItemDto> PaymentStatuses { get; set; } = [];

    public IEnumerable<EnumItemDto> QuestionTargets { get; set; } = [];

    public IEnumerable<EnumItemDto> QuestionTypes { get; set; } = [];

    public IEnumerable<EnumItemDto> Roles { get; set; } = [];

    public IEnumerable<EnumItemDto> TaskStatuses { get; set; } = [];

    public IEnumerable<EnumItemDto> TaskTypes { get; set; } = [];
}
