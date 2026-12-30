namespace CRM.AlMohtaref.Application.Features.Tasks.DistributeContacts;

public record TaskTimeSlotCommand(
    DateTime StartTime,
    DateTime EndTime
);
