namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public record TeamTasksOverviewDto(
    int ActiveEmployeesCount,
    int OpenCount,
    int OverdueCount,
    int CompletedLastWeekCount,
    List<EmployeeTasksDto> Employees);
