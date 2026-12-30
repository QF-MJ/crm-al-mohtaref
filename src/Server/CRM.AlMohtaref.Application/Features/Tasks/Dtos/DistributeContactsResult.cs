namespace CRM.AlMohtaref.Application.Features.Tasks.Dtos;

public sealed record DistributeContactsResult(
    int TotalDistributedContacts,
    int TotalCreatedTasks,
    int TotalCreatedSubTasks,
    int RemainingContactsCount
);

