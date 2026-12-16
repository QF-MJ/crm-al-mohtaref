namespace CRM.AlMohtaref.Domain.Entities.Questions;


public class Question
{
    public Guid Id { get; set; }

    public string Text { get; private set; }

    public ICollection<QuestionSheet> QuestionSheets { get; private set; }

    private Question()
    {
        Text = string.Empty;
        QuestionSheets = new List<QuestionSheet>();
    }



    public Question(Guid id, string text) : this()
    {
        Id = id;
        Text = text.Trim();
    }

    public Question(string text) : this()
    {
        Text = text.Trim();
    }
}