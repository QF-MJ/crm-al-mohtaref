namespace CRM.AlMohtaref.Application.Features.Issues.Dtos;

public sealed record IssueDto(
    Guid Id,
    string Title,
    string StatusName,
    DateTime EndTime,
    string? AssignedToUserFullName
);
