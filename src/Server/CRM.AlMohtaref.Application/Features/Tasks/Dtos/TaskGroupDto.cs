namespace CRM.AlMohtaref.Application.Features.Tasks.Dtos;

public sealed record TaskGroupDto(
    string Title,
    string? AssignedToUserFullName,
    string StatusName,
    List<GroupSubTaskDto> SubTasks
);
