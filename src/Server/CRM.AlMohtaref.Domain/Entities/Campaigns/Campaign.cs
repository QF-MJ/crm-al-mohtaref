using CRM.AlMohtaref.Domain.Entities.Academy;
using CRM.AlMohtaref.Domain.Entities.Questions;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using TaskEntity = CRM.AlMohtaref.Domain.Entities.Tasks.Task;

namespace CRM.AlMohtaref.Domain.Entities.Campaigns;

public class Campaign
{
    public Guid Id { get; private set; }

    public string Title { get; private set; }

    public string? Description { get; private set; }

    public Guid TrackId { get; private set; }

    public Guid? TaskId { get; private set; }

    public string? SpreadsheetId { get; private set; }

    public Guid CreatedByUserId { get; private set; }

    public decimal? Budget { get; private set; }

    public Track Track { get; private set; }

    public TaskEntity? Task { get; private set; }

    public User CreatedByUser { get; private set; }

    public CampaignStatus CampaignStatus { get; private set; }

    public ICollection<CampaignLead> Leads { get; private set; }

    public ICollection<PlatformCampaign> PlatformCampaigns { get; private set; }

    public ICollection<Sheet> Sheets { get; private set; }

    private Campaign()
    {
        Title = string.Empty;
        Track = null!;
        Task = null!;
        CreatedByUser = null!;
        CampaignStatus = CampaignStatus.New;
        Leads = new List<CampaignLead>();
        PlatformCampaigns = new List<PlatformCampaign>();
        Sheets = new List<Sheet>();
    }

    public Campaign(Guid Id , string title, Guid trackId, Guid createdByUserId, CampaignStatus campaignStatus,
        string? description = null,decimal? budget = null)
        : this()
    {
        Title = title;
        TrackId = trackId;
        CreatedByUserId = createdByUserId;
        CampaignStatus = campaignStatus;
        Description = description;
        Budget = budget;
        this.Id = Id;
    }

    public void ChangeStatus(CampaignStatus newStatus)
    {
        CampaignStatus = newStatus; 
    }

    public void AssignTask(Guid taskId)
    {
        TaskId = taskId;
    }

    public void UpdateDetails(string title, string description, Guid trackId, decimal budget)
    {
        Title = title;
        Description = description;
        TrackId = trackId;
        Budget = budget;
    }

    public void SynchronizePlatforms(IEnumerable<Guid> platformIds)
    {
        var targetIds = platformIds.Distinct()
            .ToHashSet();

        var toRemove = PlatformCampaigns
            .Where(cp => !targetIds.Contains(cp.PlatformId))
            .ToList();

        foreach (var item in toRemove)
        {
            PlatformCampaigns.Remove(item);
        }

        var existingIds = PlatformCampaigns.Select(cp => cp.PlatformId).ToHashSet();
        var toAdd = targetIds.Where(id => !existingIds.Contains(id));

        foreach (var platformId in toAdd)
        {
            PlatformCampaigns.Add(new PlatformCampaign(platformId, Id));
        }
    }

    public void UpdateSpreadsheetSheetId(string spreatSheetId)
    {
        SpreadsheetId = spreatSheetId;

        CampaignStatus = CampaignStatus.InProgress;
    }

    public IEnumerable<string> GetNewSheetNames(IEnumerable<string> sheetsNames)
    {
        var existingSheets = Sheets.Select(s => s.Name).ToHashSet();

        return sheetsNames
            .Where(name => !existingSheets.Contains(name))
            .ToList();
    }
}
