using System.Text.Json.Serialization;

namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.StudentSection;

public class StudentSectionDto
{
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public StudentDto? MainInfo { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<TagLookupDto>? Tags { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<StudentCampaignLeadDto>? CampaignLeads { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<StudentEnrollmentDto>? Enrollments { get; set; }
}
