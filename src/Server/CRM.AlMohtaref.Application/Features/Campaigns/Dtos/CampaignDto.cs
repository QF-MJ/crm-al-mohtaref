using System.Text.Json.Serialization;
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;

namespace CRM.AlMohtaref.Application.Features.Campaigns.Dtos
{
    public class CampaignDto
    {
        public Guid Id { get; private set; }

        public string? Title { get; private set; }

        public string? Description { get; private set; }

        public string? SpreadsheetId { get; private set; }

        public decimal? Budget { get; private set; }

        public CampaignTrackDto Track { get; set; }

        public string? CreatedByUserFullName { get; set; }

        public string? CampaignStatus { get; private set; }

        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public ICollection<LookupItemDto>? Platforms { get; set; }

        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public ICollection<CampaignSheetDto>? Sheets { get; set; }

        public CampaignDto(Guid id, string? title, string? description, string? spreadsheetId, decimal? budget,
            CampaignTrackDto track, string? createdByUserFullName, string? campaignStatus)
        {
            Id = id;
            Title = title;
            Description = description;
            SpreadsheetId = spreadsheetId;
            Budget = budget;
            Track = track;
            CreatedByUserFullName = createdByUserFullName;
            CampaignStatus = campaignStatus;
        }
    }
}
