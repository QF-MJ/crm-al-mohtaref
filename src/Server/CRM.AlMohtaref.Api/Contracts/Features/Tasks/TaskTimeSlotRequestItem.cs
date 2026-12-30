using CRM.AlMohtaref.Application.Features.Tasks.DistributeContacts;

namespace CRM.AlMohtaref.Api.Contracts.Features.Tasks;

public sealed record TaskTimeSlotRequestItem(DateTime StartTime, DateTime EndTime)
{
    public TaskTimeSlotCommand ToCommand() => new(StartTime, EndTime);
}
