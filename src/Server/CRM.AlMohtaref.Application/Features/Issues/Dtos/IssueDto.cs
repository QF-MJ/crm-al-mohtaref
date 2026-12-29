using CRM.AlMohtaref.Domain.Enums;
using System.Text.Json.Serialization;

namespace CRM.AlMohtaref.Application.Features.Issues.Dtos;

public sealed record IssueDto(
    Guid Id,
    string Title,
    string StatusName,
    IssueStatus Status,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] 
    DateTime? EndTime,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] 
    string? AssignedToUserFullName
);
