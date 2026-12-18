namespace CRM.AlMohtaref.Application.Features.Issues.Dtos;

public sealed record IssueDetailsDto(
    Guid Id,
    string Title,
    string? Description,
    string? ResolutionNote,
    string StatusName,
    Guid TaskId,
    string TaskTitle,
    Guid CreatedByUserId,
    string CreatedByUserName,
    Guid? AssignedToUserId,
    string? AssignedToUserName
);
