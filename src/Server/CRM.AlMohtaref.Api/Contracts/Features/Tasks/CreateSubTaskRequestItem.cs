using CRM.AlMohtaref.Application.Features.Tasks.CreateTask;

namespace CRM.AlMohtaref.Api.Contracts.Features.Tasks;

public sealed record CreateSubTaskRequestItem(Guid ContactId, List<Guid> StudentIds)
{
    public CreateSubTaskItemCommand ToCommand() => new(ContactId, StudentIds);
}
