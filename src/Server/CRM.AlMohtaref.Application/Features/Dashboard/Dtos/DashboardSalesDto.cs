using CRM.AlMohtaref.Application.Common.Extensions;

namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public class DashboardSalesDto
{
    public int ContactsCount { get; set; }

    public int StudentsCount { get; set; }

    public int EnrolledStudentsCount { get; set; }

    public decimal EnrolledStudentsPercentage => EnrolledStudentsCount.ToPercentageOf(StudentsCount);

    public int EnrollmentsCount { get; set; }

    public List<KeyCountDto> EnrollmentsByPaymentStatus { get; set; } = [];

    public int PaymentsCount { get; set; }

    public decimal TotalPaidAmount { get; set; }

    public decimal AveragePaymentAmount => PaymentsCount == 0 ? 0 : Math.Round(TotalPaidAmount / PaymentsCount, 2);

    // course fees of all enrollments
    public decimal ExpectedAmount { get; set; }

    public decimal OutstandingAmount { get; set; }
}
