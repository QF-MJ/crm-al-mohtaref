using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Features.Issues.Dtos;

public sealed record IssueDto(
    Guid Id,
    string Title,
    string StatusName,
    IssueStatus Status,
    DateTime? EndTime,
    string? AssignedToUserFullName
);
