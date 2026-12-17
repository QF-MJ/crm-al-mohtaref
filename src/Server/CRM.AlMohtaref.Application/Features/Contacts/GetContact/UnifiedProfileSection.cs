using System.Text.Json.Serialization;

namespace CRM.AlMohtaref.Application.Features.Contacts.GetContact;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum UnifiedProfileSection
{
    ContactMainInfo,
    ContactNotes,
    ContactTags,
    ContactStudents,
    StudentTags,
    StudentCampaignLeads,
    StudentEnrollments,
    StudentPayments
}
