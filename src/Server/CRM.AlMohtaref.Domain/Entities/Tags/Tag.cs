using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Domain.Entities.Students;

namespace CRM.AlMohtaref.Domain.Entities.Tags;

public class Tag
{
    public Guid Id { get; private set; }

    public string Name { get; private set; }

    public ICollection<ContactTag> ContactTags { get; private set; }

    public ICollection<StudentTag> StudentTags { get; private set; }

    public ICollection<OptionTag> OptionTags { get; private set; }

    private Tag()
    {
        Name = string.Empty;
        ContactTags = new List<ContactTag>();
        StudentTags = new List<StudentTag>();
        OptionTags = new List<OptionTag>();
    }

    public Tag(Guid id, string name) : this()
    {
        Id = id;
        Name = name;
        ContactTags = new List<ContactTag>();
        StudentTags = new List<StudentTag>();
        OptionTags = new List<OptionTag>();
    }

    public Tag(string name) : this()
    {
        Name = name;
        ContactTags = new List<ContactTag>();
        StudentTags = new List<StudentTag>();
        OptionTags = new List<OptionTag>();
    }
}
