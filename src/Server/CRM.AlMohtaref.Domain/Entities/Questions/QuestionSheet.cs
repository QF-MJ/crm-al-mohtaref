using CRM.AlMohtaref.Domain.Entities.Campaigns;

namespace CRM.AlMohtaref.Domain.Entities.Questions;

public class QuestionSheet
{
    public Guid Id { get; private set; }

    public Guid QuestionId { get; private set; }

    public Guid SheetId { get; private set; }

    // null for free-text questions
    public Guid? OptionSetId { get; private set; }

    public Question Question { get; private set; }

    public Sheet Sheet { get; private set; }

    public OptionSet? OptionSet { get; private set; }

    public Guid? ConfigurationId { get; private set; }

    public QuestionConfiguration Configuration { get; private set; }


    private QuestionSheet()
    {
        Question = null!;
        Sheet = null!;
        Configuration = null!;
    }

    public QuestionSheet(Guid questionId, Guid sheetId, Guid? configurationId = null, Guid? optionSetId = null) : this()
    {
        QuestionId = questionId;
        SheetId = sheetId;
        OptionSetId = optionSetId;
        ConfigurationId = configurationId;
    }

    public void ChangeOptionSet(Guid? optionSetId)
    {
        OptionSetId = optionSetId;
    }

    public bool IsConfigurationChanged(Guid configurationId)
    {
        return ConfigurationId != configurationId;
    }

    public void Update(Guid configurationId, Guid? optionSetId)
    {
        if (IsConfigurationChanged(configurationId))
            ChangeConfiguration(configurationId);

        ChangeOptionSet(optionSetId);
    }

    public void ChangeConfiguration(Guid configurationId)
    {
        ConfigurationId = configurationId;
    }
}