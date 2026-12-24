using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Domain.Entities.Contacts;

public class Note
{
    public Guid Id { get; private set; }

    public string Text { get; private set; }

    public NoteSource Source { get; private set; }


    public Guid ContactId { get; private set; }

    public Contact Contact { get; private set; }


    public Guid CreatedByUserId { get; private set; }

    public User CreatedByUser { get; private set; }


    private Note() { }

    public Note(Guid id, string text, Guid contactId, NoteSource source, Guid? createdByUserId)
    {
        Source = source;
        Id = id;
        Text = text;
        ContactId = contactId;
        CreatedByUserId = createdByUserId ?? throw new ArgumentException("معرف المستخدم مطلوب.");
    }

    public void Update(string text, NoteSource source)
    {
        Text = text;
        Source = source;
    }


}
