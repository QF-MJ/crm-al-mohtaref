using CRM.AlMohtaref.Application.Common.Extensions;

namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public record CoursesOverviewDto(
    int RunningCount,
    int UpcomingCount,
    int FinishedCount,
    int Capacity,
    int EnrolledCount,
    List<DashboardCourseItemDto> Items)
{
    public int AvailableSeats => Math.Max(0, Capacity - EnrolledCount);

    public decimal OccupancyPercentage => EnrolledCount.ToPercentageOf(Capacity);
}
