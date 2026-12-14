namespace CRM.AlMohtaref.Application.Features.Tasks.CreateTask;

public record CreateSubTaskItemCommand(
    Guid ContactId,
    List<Guid> StudentIds
);
