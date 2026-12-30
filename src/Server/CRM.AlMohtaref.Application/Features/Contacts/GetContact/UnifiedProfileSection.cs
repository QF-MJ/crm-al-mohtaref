using System.Text.Json.Serialization;

namespace CRM.AlMohtaref.Application.Features.Contacts.GetContact;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum UnifiedProfileSection
{
    ContactMainInfo,
    ContactSalesOverview,
    ContactCustomerServiceOverview,
    ContactNotes,
    ContactTags,
    ContactStudents,
    ContactCustomerService,
    ContactTasks,
    StudentTags,
    StudentCampaignLeads,
    StudentEnrollments,
    StudentPayments
}


