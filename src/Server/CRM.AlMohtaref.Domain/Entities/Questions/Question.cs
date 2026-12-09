namespace CRM.AlMohtaref.Domain.Entities.Questions;


public class Question
{
    public Guid Id { get; set; }

    public string Text { get; private set; }

    public Guid? ConfigurationId { get; private set; }

    public QuestionConfiguration Configuration { get; private set; }

    public ICollection<QuestionSheet> QuestionSheets { get; private set; }

    private Question()
    {
        Text = string.Empty;
        Configuration = null!;
        QuestionSheets = new List<QuestionSheet>();
    }



    public Question(Guid id, string text) : this()
    {
        Id = id;
        Text = text.Trim();
    }

    public Question(string text, Guid configurationId) : this()
    {
        ConfigurationId = configurationId;
        Text = text.Trim();
    }

    public void ChangeConfiguration(Guid configurationId)
    {
        ConfigurationId = configurationId;
    }
}