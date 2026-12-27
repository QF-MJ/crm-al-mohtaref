using CRM.AlMohtaref.Application.Common.Extensions;

namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.ContactSection;

public class ContactSalesOverviewDto
{
    // Students
    public int StudentsCount { get; set; }

    public int EnrolledStudentsCount { get; set; }

    public decimal EnrolledStudentsPercentage => EnrolledStudentsCount.ToPercentageOf(StudentsCount);

    // Campaigns
    public int CampaignLeadsCount { get; set; }

    // Enrollments
    public int EnrollmentsCount { get; set; }

    // Payments
    public int PaymentsCount { get; set; }

    public decimal TotalPaidAmount { get; set; }

    // Tasks
    public int TasksCount { get; set; }

    public int CompletedTasksCount { get; set; }

    public int PendingTasksCount { get; set; }

    public int InProgressTasksCount { get; set; }

    public int OverdueTasksCount { get; set; }

    public decimal CompletedTasksPercentage => CompletedTasksCount.ToPercentageOf(TasksCount);

    public decimal OverdueTasksPercentage => OverdueTasksCount.ToPercentageOf(TasksCount);
}
