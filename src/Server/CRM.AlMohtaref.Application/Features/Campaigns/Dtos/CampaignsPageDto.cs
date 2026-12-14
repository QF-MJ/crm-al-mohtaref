using CRM.AlMohtaref.Application.Common.Dtos;

namespace CRM.AlMohtaref.Application.Features.Campaigns.Dtos
{
    public class CampaignsPageDto
    {
        public List<CampaignListItemDto> Items { get; set; } = new();

        public PageDto Page { get; set; } = null!;
    }
}
