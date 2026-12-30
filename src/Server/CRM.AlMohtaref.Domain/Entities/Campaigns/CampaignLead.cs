using CRM.AlMohtaref.Domain.Entities.Students;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Domain.Entities.Campaigns;

public class CampaignLead
{
    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    public Guid? PlatformCampaignId { get; private set; }

    public Guid StudentId { get; private set; }

    public Campaign Campaign { get; private set; }

    public PlatformCampaign? PlatformCampaign { get; private set; }

    public LeadStatus Status { get; private set; }

    public ContactStatus ContactStatus {  get; set; }

    public Student Student { get; private set; }

    private CampaignLead()
    {
        Campaign = null!;
        Status = LeadStatus.New;
        ContactStatus = ContactStatus.None;
        Student = null!;
    }

    public CampaignLead(Guid campaignId, Guid? platformCampaignId, LeadStatus status, Guid studentId) : this()
    {
        CampaignId = campaignId;
        PlatformCampaignId = platformCampaignId;
        Status = status;
        StudentId = studentId;
    }

    // used when the student is new (its Id is generated on save)
    public CampaignLead(Guid campaignId, Guid? platformCampaignId, LeadStatus status, Student student) : this()
    {
        CampaignId = campaignId;
        PlatformCampaignId = platformCampaignId;
        Status = status;
        Student = student;
    }

    public void ChangeStatus(LeadStatus status)
    {
        Status = status;
    }
}