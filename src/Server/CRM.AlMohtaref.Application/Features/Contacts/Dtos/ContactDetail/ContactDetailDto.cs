using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.ContactSection;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.StudentSection;
using System.Text.Json.Serialization;

namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail;

public class ContactDetailDto
{
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public ContactSectionDto? Contact { get; set; }


    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public StudentSectionDto? Student { get; set; }
}
