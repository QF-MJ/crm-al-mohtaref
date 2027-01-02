using CRM.AlMohtaref.Application.Common.Extensions;

namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public class MyTaskDistributionDto
{
    public int TotalCount => PendingCount + InProgressCount + OnHoldCount + CompletedCount + CancelledCount;

    public int PendingCount { get; set; }

    public int InProgressCount { get; set; }

    public int OnHoldCount { get; set; }

    public int CompletedCount { get; set; }

    public int CancelledCount { get; set; }

    public decimal CompletedPercentage => CompletedCount.ToPercentageOf(TotalCount);
}
