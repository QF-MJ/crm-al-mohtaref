using CRM.AlMohtaref.Application.Features.Dashboard.Dtos;
using CRM.AlMohtaref.Application.Features.Dashboard.GetDashboard;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Domain.Extensions;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Infrastructure.Repositories
{
    public class DashboardRepository(AppDbContext db)
        : IDashboardRepository
    {
        public async Task<DashboardDetailDto?> GetDetailAsync(GetDashboardQuery query, CancellationToken ct)
        {
            var sections = query.Sections;

            bool includeTaskSummary = sections.Contains(DashboardSection.MyTaskSummary);
            bool includeTaskDistribution = sections.Contains(DashboardSection.MyTaskDistribution);
            bool includeWeekTasks = sections.Contains(DashboardSection.MyWeekTasks);
            bool includeUpcomingTasks = sections.Contains(DashboardSection.MyUpcomingTasks);
            bool includeActiveCampaigns = sections.Contains(DashboardSection.ActiveCampaigns);
            bool includeCustomerService = sections.Contains(DashboardSection.CustomerServiceOverview);
            bool includeSales = sections.Contains(DashboardSection.SalesOverview);
            bool includeCampaigns = sections.Contains(DashboardSection.CampaignsOverview);
            bool includeCourses = sections.Contains(DashboardSection.CoursesOverview);
            bool includeTeam = sections.Contains(DashboardSection.TeamTasksOverview);

            var now = DateTime.UtcNow;
            var weekAgo = now.AddDays(-7);
            var offset = TimeSpan.FromMinutes(query.UtcOffsetMinutes);
            var today = DateOnly.FromDateTime(now.Add(offset));

            var day0 = now.Add(offset).Date.Subtract(offset);
            var day1 = day0.AddDays(1);
            var day2 = day0.AddDays(2);
            var day3 = day0.AddDays(3);
            var day4 = day0.AddDays(4);
            var day5 = day0.AddDays(5);
            var day6 = day0.AddDays(6);
            var day7 = day0.AddDays(7);

            var myTasks = db.Tasks.Where(t => t.AssignedToUserId == query.UserId
                && ((t.TaskStatus != TaskStatus.Completed && t.TaskStatus != TaskStatus.Cancelled)
                    || t.EndTime >= weekAgo));
            var myOpenTasks = myTasks.Where(t => t.TaskStatus != TaskStatus.Completed && t.TaskStatus != TaskStatus.Cancelled);

            var openTasks = db.Tasks.Where(t => t.TaskStatus != TaskStatus.Completed && t.TaskStatus != TaskStatus.Cancelled);
            var completedTasks = db.Tasks.Where(t => t.TaskStatus == TaskStatus.Completed && t.EndTime >= weekAgo);

            var activeCampaigns = db.Campaigns.Where(c => c.CampaignStatus == CampaignStatus.InProgress);
            var activeCourses = db.Courses.Where(c => c.EndTime >= today);

            var issues = db.Issues.Where(i => i.IssueStatus == IssueStatus.Open
                || i.IssueStatus == IssueStatus.InProgress
                || i.Task == null
                || i.Task.EndTime >= weekAgo);

            var result = await db.Users
                .AsNoTracking()
                .Where(u => u.Id == query.UserId)
                .AsSingleQuery()
                .Select(u => new
                {
                    UpcomingTasks = myOpenTasks
                        .Where(t => includeUpcomingTasks && t.EndTime >= now)
                        .OrderBy(t => t.EndTime)
                        .Take(5)
                        .Select(t => new { t.Id, t.Title, t.TaskType, t.TaskStatus, t.EndTime })
                        .ToList(),

                    BudgetLeadsCount = includeCampaigns
                        ? db.CampaignLeads.Count(l => l.Campaign.Budget != null)
                        : 0,

                    Dashboard = new DashboardDetailDto
                    {
                        MyTaskSummary = includeTaskSummary
                            ? new MyTaskSummaryDto(
                                myTasks.Count(),
                                myOpenTasks.Count(),
                                myOpenTasks.Count(t => t.EndTime < now),
                                myOpenTasks.Count(t => t.EndTime >= day0 && t.EndTime < day1),
                                myTasks.Count(t => t.TaskStatus == TaskStatus.Completed),
                                new List<KeyCountDto>
                                {
                                    new KeyCountDto(nameof(TaskType.Normal), myOpenTasks.Count(t => t.TaskType == TaskType.Normal)),
                                    new KeyCountDto(nameof(TaskType.Issue), myOpenTasks.Count(t => t.TaskType == TaskType.Issue)),
                                    new KeyCountDto(nameof(TaskType.Campaign), myOpenTasks.Count(t => t.TaskType == TaskType.Campaign)),
                                    new KeyCountDto(nameof(TaskType.Contact), myOpenTasks.Count(t => t.TaskType == TaskType.Contact)),
                                    new KeyCountDto(nameof(TaskType.Payment), myOpenTasks.Count(t => t.TaskType == TaskType.Payment)),
                                    new KeyCountDto(nameof(TaskType.SubTask), myOpenTasks.Count(t => t.TaskType == TaskType.SubTask))
                                })
                            : null,

                        MyTaskDistribution = includeTaskDistribution
                            ? new MyTaskDistributionDto
                            {
                                PendingCount = myTasks.Count(t => t.TaskStatus == TaskStatus.Pending),
                                InProgressCount = myTasks.Count(t => t.TaskStatus == TaskStatus.InProgress),
                                OnHoldCount = myTasks.Count(t => t.TaskStatus == TaskStatus.OnHold),
                                CompletedCount = myTasks.Count(t => t.TaskStatus == TaskStatus.Completed),
                                CancelledCount = myTasks.Count(t => t.TaskStatus == TaskStatus.Cancelled)
                            }
                            : null,

                        MyWeekTasks = includeWeekTasks
                            ? new MyWeekTasksDto(
                                myOpenTasks.Count(t => t.EndTime >= now && t.EndTime < day7),
                                new List<DayTasksCountDto>
                                {
                                    new DayTasksCountDto(today.AddDays(0), myOpenTasks.Count(t => t.EndTime >= now && t.EndTime >= day0 && t.EndTime < day1)),
                                    new DayTasksCountDto(today.AddDays(1), myOpenTasks.Count(t => t.EndTime >= now && t.EndTime >= day1 && t.EndTime < day2)),
                                    new DayTasksCountDto(today.AddDays(2), myOpenTasks.Count(t => t.EndTime >= now && t.EndTime >= day2 && t.EndTime < day3)),
                                    new DayTasksCountDto(today.AddDays(3), myOpenTasks.Count(t => t.EndTime >= now && t.EndTime >= day3 && t.EndTime < day4)),
                                    new DayTasksCountDto(today.AddDays(4), myOpenTasks.Count(t => t.EndTime >= now && t.EndTime >= day4 && t.EndTime < day5)),
                                    new DayTasksCountDto(today.AddDays(5), myOpenTasks.Count(t => t.EndTime >= now && t.EndTime >= day5 && t.EndTime < day6)),
                                    new DayTasksCountDto(today.AddDays(6), myOpenTasks.Count(t => t.EndTime >= now && t.EndTime >= day6 && t.EndTime < day7))
                                })
                            : null,

                        ActiveCampaigns = includeActiveCampaigns
                            ? new ActiveCampaignsDto(
                                activeCampaigns.Count(),
                                activeCampaigns.Sum(c => c.Budget) ?? 0,
                                activeCampaigns
                                    .OrderByDescending(c => c.Title)
                                    .Take(5)
                                    .Select(c => new DashboardCampaignItemDto(
                                        c.Id,
                                        c.Title,
                                        c.Track.Name,
                                        c.Budget,
                                        c.Leads.Count(),
                                        c.Leads.Count(l => l.Status == LeadStatus.Confirmed || l.Status == LeadStatus.Assigned)))
                                    .ToList())
                            : null,

                        CustomerServiceOverview = includeCustomerService
                            ? new DashboardCustomerServiceDto
                            {
                                IssuesCount = issues.Count(),
                                OpenIssuesCount = issues.Count(i => i.IssueStatus == IssueStatus.Open),
                                InProgressIssuesCount = issues.Count(i => i.IssueStatus == IssueStatus.InProgress),
                                ResolvedIssuesCount = issues.Count(i => i.IssueStatus == IssueStatus.Resolved),
                                ClosedIssuesCount = issues.Count(i => i.IssueStatus == IssueStatus.Closed),
                                CustomerServiceManagerEscalationsCount = issues.Count(i => i.EscalationLevel == IssueEscalationLevel.CustomerServiceManager),
                                AdministrationEscalationsCount = issues.Count(i => i.EscalationLevel == IssueEscalationLevel.Administration),
                                ByType = new List<KeyCountDto>
                                {
                                    new KeyCountDto(nameof(IssueType.Course), issues.Count(i => i.IssueType == IssueType.Course)),
                                    new KeyCountDto(nameof(IssueType.Group), issues.Count(i => i.IssueType == IssueType.Group)),
                                    new KeyCountDto(nameof(IssueType.Instructor), issues.Count(i => i.IssueType == IssueType.Instructor)),
                                    new KeyCountDto(nameof(IssueType.Session), issues.Count(i => i.IssueType == IssueType.Session)),
                                    new KeyCountDto(nameof(IssueType.Subscription), issues.Count(i => i.IssueType == IssueType.Subscription)),
                                    new KeyCountDto(nameof(IssueType.Payment), issues.Count(i => i.IssueType == IssueType.Payment)),
                                    new KeyCountDto(nameof(IssueType.Student), issues.Count(i => i.IssueType == IssueType.Student))
                                }
                            }
                            : null,

                        SalesOverview = includeSales
                            ? new DashboardSalesDto
                            {
                                ContactsCount = db.Contacts.Count(),
                                StudentsCount = db.Students.Count(),
                                EnrolledStudentsCount = db.Students.Count(s => s.Enrollments.Any()),
                                EnrollmentsCount = db.Enrollments.Count(),
                                EnrollmentsByPaymentStatus = new List<KeyCountDto>
                                {
                                    new KeyCountDto(nameof(PaymentStatus.Unpaid), db.Enrollments.Count(e => e.PaymentStatus == PaymentStatus.Unpaid)),
                                    new KeyCountDto(nameof(PaymentStatus.PartiallyPaid), db.Enrollments.Count(e => e.PaymentStatus == PaymentStatus.PartiallyPaid)),
                                    new KeyCountDto(nameof(PaymentStatus.PendingRemainingPayment), db.Enrollments.Count(e => e.PaymentStatus == PaymentStatus.PendingRemainingPayment)),
                                    new KeyCountDto(nameof(PaymentStatus.Paid), db.Enrollments.Count(e => e.PaymentStatus == PaymentStatus.Paid))
                                },
                                PaymentsCount = db.Payments.Count(),
                                TotalPaidAmount = db.Payments.Sum(p => (decimal?)p.AmountPaid) ?? 0,
                                ExpectedAmount = db.Enrollments.Sum(e => (decimal?)e.Course.Fees) ?? 0,
                                OutstandingAmount = db.Enrollments
                                    .Where(e => e.Course.Fees > e.TotalPayment)
                                    .Sum(e => (decimal?)(e.Course.Fees - e.TotalPayment)) ?? 0
                            }
                            : null,

                        CampaignsOverview = includeCampaigns
                            ? new CampaignsOverviewDto
                            {
                                CampaignsCount = db.Campaigns.Count(),
                                CampaignsByStatus = new List<KeyCountDto>
                                {
                                    new KeyCountDto(nameof(CampaignStatus.New), db.Campaigns.Count(c => c.CampaignStatus == CampaignStatus.New)),
                                    new KeyCountDto(nameof(CampaignStatus.Approved), db.Campaigns.Count(c => c.CampaignStatus == CampaignStatus.Approved)),
                                    new KeyCountDto(nameof(CampaignStatus.InProgress), db.Campaigns.Count(c => c.CampaignStatus == CampaignStatus.InProgress)),
                                    new KeyCountDto(nameof(CampaignStatus.Completed), db.Campaigns.Count(c => c.CampaignStatus == CampaignStatus.Completed)),
                                    new KeyCountDto(nameof(CampaignStatus.NeedsModification), db.Campaigns.Count(c => c.CampaignStatus == CampaignStatus.NeedsModification)),
                                    new KeyCountDto(nameof(CampaignStatus.Cancelled), db.Campaigns.Count(c => c.CampaignStatus == CampaignStatus.Cancelled)),
                                    new KeyCountDto(nameof(CampaignStatus.Rejected), db.Campaigns.Count(c => c.CampaignStatus == CampaignStatus.Rejected))
                                },
                                TotalBudget = db.Campaigns.Sum(c => c.Budget) ?? 0,
                                LeadsCount = db.CampaignLeads.Count(),
                                ConvertedLeadsCount = db.CampaignLeads
                                    .Count(l => l.Status == LeadStatus.Confirmed || l.Status == LeadStatus.Assigned),
                                LeadsByStatus = new List<KeyCountDto>
                                {
                                    new KeyCountDto(nameof(LeadStatus.New), db.CampaignLeads.Count(l => l.Status == LeadStatus.New)),
                                    new KeyCountDto(nameof(LeadStatus.Interested), db.CampaignLeads.Count(l => l.Status == LeadStatus.Interested)),
                                    new KeyCountDto(nameof(LeadStatus.ThinkingTime), db.CampaignLeads.Count(l => l.Status == LeadStatus.ThinkingTime)),
                                    new KeyCountDto(nameof(LeadStatus.Negotiating), db.CampaignLeads.Count(l => l.Status == LeadStatus.Negotiating)),
                                    new KeyCountDto(nameof(LeadStatus.TrialTaken), db.CampaignLeads.Count(l => l.Status == LeadStatus.TrialTaken)),
                                    new KeyCountDto(nameof(LeadStatus.Declined), db.CampaignLeads.Count(l => l.Status == LeadStatus.Declined)),
                                    new KeyCountDto(nameof(LeadStatus.Confirmed), db.CampaignLeads.Count(l => l.Status == LeadStatus.Confirmed)),
                                    new KeyCountDto(nameof(LeadStatus.Assigned), db.CampaignLeads.Count(l => l.Status == LeadStatus.Assigned)),
                                    new KeyCountDto(nameof(LeadStatus.WrongNumber), db.CampaignLeads.Count(l => l.Status == LeadStatus.WrongNumber)),
                                    new KeyCountDto(nameof(LeadStatus.NextCourse), db.CampaignLeads.Count(l => l.Status == LeadStatus.NextCourse)),
                                    new KeyCountDto(nameof(LeadStatus.WhatsAppDetails), db.CampaignLeads.Count(l => l.Status == LeadStatus.WhatsAppDetails))
                                },
                                LeadsByContactStatus = new List<KeyCountDto>
                                {
                                    new KeyCountDto(nameof(ContactStatus.None), db.CampaignLeads.Count(l => l.ContactStatus == ContactStatus.None)),
                                    new KeyCountDto(nameof(ContactStatus.NoAnswer), db.CampaignLeads.Count(l => l.ContactStatus == ContactStatus.NoAnswer)),
                                    new KeyCountDto(nameof(ContactStatus.Contacted), db.CampaignLeads.Count(l => l.ContactStatus == ContactStatus.Contacted)),
                                    new KeyCountDto(nameof(ContactStatus.CallLater), db.CampaignLeads.Count(l => l.ContactStatus == ContactStatus.CallLater)),
                                    new KeyCountDto(nameof(ContactStatus.Contacting), db.CampaignLeads.Count(l => l.ContactStatus == ContactStatus.Contacting))
                                },
                                LeadsByPlatform = db.Platforms
                                    .OrderByDescending(p => p.PlatformCampaigns.SelectMany(pc => pc.Leads).Count())
                                    .Take(5)
                                    .Select(p => new PlatformLeadsDto(
                                        p.Name,
                                        p.PlatformCampaigns.SelectMany(pc => pc.Leads).Count(),
                                        p.PlatformCampaigns.SelectMany(pc => pc.Leads)
                                            .Count(l => l.Status == LeadStatus.Confirmed || l.Status == LeadStatus.Assigned)))
                                    .ToList()
                            }
                            : null,

                        CoursesOverview = includeCourses
                            ? new CoursesOverviewDto(
                                activeCourses.Count(c => c.StartTime <= now),
                                activeCourses.Count(c => c.StartTime > now),
                                db.Courses.Count(c => c.EndTime < today),
                                activeCourses.Sum(c => (int?)c.MaxCapacity) ?? 0,
                                db.Enrollments.Count(e => e.Course.EndTime >= today),
                                activeCourses
                                    .OrderBy(c => c.StartTime)
                                    .Take(5)
                                    .Select(c => new DashboardCourseItemDto(
                                        c.Id, c.Name, c.StartTime, c.EndTime, c.Enrollments.Count(), c.MaxCapacity))
                                    .ToList())
                            : null,

                        TeamTasksOverview = includeTeam
                            ? new TeamTasksOverviewDto(
                                db.Users.Count(e => e.IsActive),
                                openTasks.Count(),
                                openTasks.Count(t => t.EndTime < now),
                                completedTasks.Count(),
                                db.Users
                                    .Where(e => openTasks.Any(t => t.AssignedToUserId == e.Id)
                                        || completedTasks.Any(t => t.AssignedToUserId == e.Id))
                                    .OrderByDescending(e => openTasks.Count(t => t.AssignedToUserId == e.Id && t.EndTime < now))
                                    .ThenByDescending(e => openTasks.Count(t => t.AssignedToUserId == e.Id))
                                    .Take(5)
                                    .Select(e => new EmployeeTasksDto(
                                        e.Id,
                                        e.FullName ?? string.Empty,
                                        openTasks.Count(t => t.AssignedToUserId == e.Id),
                                        openTasks.Count(t => t.AssignedToUserId == e.Id && t.EndTime < now),
                                        completedTasks.Count(t => t.AssignedToUserId == e.Id)))
                                    .ToList())
                            : null
                    }
                })
                .FirstOrDefaultAsync(ct);

            if (result == null)
                return new DashboardDetailDto();

            var dashboard = result.Dashboard;

            if (includeUpcomingTasks)
            {
                dashboard.MyUpcomingTasks = result.UpcomingTasks
                    .Select(t => new DashboardTaskItemDto(
                        t.Id,
                        t.Title,
                        t.TaskType.ToTaskTypeString(),
                        t.TaskStatus.ToTaskStatusString(),
                        t.EndTime))
                    .ToList();
            }

            if (dashboard.CampaignsOverview != null && result.BudgetLeadsCount > 0)
            {
                dashboard.CampaignsOverview.CostPerLead =
                    Math.Round(dashboard.CampaignsOverview.TotalBudget / result.BudgetLeadsCount, 2);
            }

            return dashboard;
        }
    }
}