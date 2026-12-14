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

    private QuestionSheet()
    {
        Question = null!;
        Sheet = null!;
    }

    public QuestionSheet(Guid questionId, Guid sheetId, Guid? optionSetId = null) : this()
    {
        QuestionId = questionId;
        SheetId = sheetId;
        OptionSetId = optionSetId;
    }

    public void ChangeOptionSet(Guid? optionSetId)
    {
        OptionSetId = optionSetId;
    }

    public bool IsConfigurationChanged(Guid configurationId)
    {
        return Question?.ConfigurationId != null && Question.ConfigurationId != configurationId;
    }

    public void Update(Guid configurationId, Guid? optionSetId)
    {
        if (Question.ConfigurationId == null || IsConfigurationChanged(configurationId))
            Question.ChangeConfiguration(configurationId);

        ChangeOptionSet(optionSetId);
    }
}