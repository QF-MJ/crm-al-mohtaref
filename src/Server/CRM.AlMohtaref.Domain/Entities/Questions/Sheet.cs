using CRM.AlMohtaref.Domain.Entities.Campaigns;

namespace CRM.AlMohtaref.Domain.Entities.Questions;

public class Sheet
{
    public Guid Id { get; private set; }

    public string Name { get; private set; }

    public Guid CampaignId { get; private set; }

    public Campaign Campaign { get; private set; }

    public ICollection<QuestionSheet> QuestionSheets { get; private set; }

    public int LastImportedRow { get; private set; }

    public void UpdateLastImportedRow(int rowCount)
    {
        LastImportedRow = rowCount;
    }


    private Sheet()
    {
        Name = string.Empty;
        Campaign = null!;
        QuestionSheets = new List<QuestionSheet>();
    }

    public Sheet(Guid id, string name, Guid campaignId) : this()
    {
        Id = id;
        Name = name;
        CampaignId = campaignId;
    }

    public Sheet(string name, Guid campaignId) : this()
    {
        Name = name;
        CampaignId = campaignId;
    }

    public void UpdateName(string name)
    {
        Name = name;
    }
}
