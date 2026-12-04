namespace CRM.AlMohtaref.Application.Features.Tasks.CreateTask;

public record CreateSubTaskItem(
    Guid ContactId,
    List<Guid> StudentIds
);
