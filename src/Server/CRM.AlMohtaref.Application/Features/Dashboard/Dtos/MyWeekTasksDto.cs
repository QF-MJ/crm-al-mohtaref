namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public record MyWeekTasksDto(int TotalCount, List<DayTasksCountDto> Days);
