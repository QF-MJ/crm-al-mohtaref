using System.Linq;
using CRM.AlMohtaref.Domain.Common;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Domain.Entities.Students;

public class Student : Person
{
    public Guid Id { get; private set; }

    // the guardian
    public Guid ContactId { get; private set; }

    public Contact Contact { get; private set; }

    public ICollection<CampaignLead> CampaignLeads { get; private set; }

    public ICollection<StudentTag> StudentTags { get; private set; }

    public ICollection<Enrollment> Enrollments { get; private set; }

    private Student()
    {
        Contact = null!;
        CampaignLeads = new List<CampaignLead>();
        StudentTags = new List<StudentTag>();
        Enrollments = new List<Enrollment>();
    }

    public Student(Guid contactId) : this()
    {
        ContactId = contactId;
    }

    public Student(string? fullName, Guid? createdByUserId) : this()
    {
        FullName = fullName;
        CreatedByUserId = createdByUserId;
    }

    public void AddTag(Guid tagId)
    {
        if (StudentTags.Any(t => t.TagId == tagId))
            return;

        StudentTags.Add(new StudentTag(tagId));
    }

    public CampaignLead AddLead(Guid campaignId, Guid? platformCampaignId, LeadStatus status)
    {
        var lead = new CampaignLead(campaignId, platformCampaignId, status, this);
        CampaignLeads.Add(lead);
        return lead;
    }
}