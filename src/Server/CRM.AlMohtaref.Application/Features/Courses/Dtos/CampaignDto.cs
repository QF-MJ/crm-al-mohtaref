
namespace CRM.AlMohtaref.Application.Features.Courses.Dtos;

public class CampaignDto
{
    public string CampaignName { get; private set; }
    public Guid CampaignId { get; private set; } 
    public CampaignDto(Guid campaignId , string campaignName)
    {
        this.CampaignName = campaignName;
        this.CampaignId = campaignId;
    }
}
