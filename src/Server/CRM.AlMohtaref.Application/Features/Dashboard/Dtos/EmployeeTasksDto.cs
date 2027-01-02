namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public record EmployeeTasksDto(Guid UserId, string FullName, int OpenCount, int OverdueCount, int CompletedLastWeekCount);
