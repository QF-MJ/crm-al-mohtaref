using CRM.AlMohtaref.Application.Common.Extensions;

namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public record DashboardCourseItemDto(Guid Id, string Name, DateTime StartTime, DateOnly EndTime, int EnrolledCount, int MaxCapacity)
{
    public decimal OccupancyPercentage => EnrolledCount.ToPercentageOf(MaxCapacity);
}
