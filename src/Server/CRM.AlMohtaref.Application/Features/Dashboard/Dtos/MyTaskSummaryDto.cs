namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public record MyTaskSummaryDto(
    int AssignedCount,
    int OpenCount,
    int OverdueCount,
    int DueTodayCount,
    int CompletedLastWeekCount,
    List<KeyCountDto> OpenByType);
