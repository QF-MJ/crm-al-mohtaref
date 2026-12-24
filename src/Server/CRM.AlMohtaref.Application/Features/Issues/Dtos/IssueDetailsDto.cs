using CRM.AlMohtaref.Domain.Enums;
using System.Text.Json.Serialization;

namespace CRM.AlMohtaref.Application.Features.Issues.Dtos;

public sealed record IssueDetailsDto(
    Guid Id,
    string Title,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] 
    string? Description,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] 
    string? ResolutionNote,
    string StatusName,
    IssueStatus Status,
    string TypeName,
    IssueType Type,
    string EscalationLevelName,
    IssueEscalationLevel EscalationLevel,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] 
    Guid? TaskId,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] 
    string? TaskTitle,
    Guid CreatedByUserId,
    string? CreatedByUserName,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] 
    Guid? AssignedToUserId,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] 
    string? AssignedToUserName
);
