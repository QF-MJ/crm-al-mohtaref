using CRM.AlMohtaref.Application.Common.Extensions;

namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.ContactSection
{
    public class ContactCustomerServiceOverviewDto
    {
        // Issues
        public int IssuesCount { get; set; }

        public int OpenIssuesCount { get; set; }

        public int InProgressIssuesCount { get; set; }

        public int ResolvedIssuesCount { get; set; }

        public int ClosedIssuesCount { get; set; }

        public decimal ResolvedIssuesPercentage => (ResolvedIssuesCount + ClosedIssuesCount).ToPercentageOf(IssuesCount);

        public decimal OpenIssuesPercentage => OpenIssuesCount.ToPercentageOf(IssuesCount);

        // Escalations
        public int CustomerServiceManagerEscalationsCount { get; set; }

        public int AdministrationEscalationsCount { get; set; }

        public decimal EscalatedIssuesPercentage => (CustomerServiceManagerEscalationsCount + AdministrationEscalationsCount).ToPercentageOf(IssuesCount);
    }
}
