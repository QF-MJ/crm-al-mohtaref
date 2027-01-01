using CRM.AlMohtaref.Domain.Common;
using CRM.AlMohtaref.Domain.Entities.Students;
using CRM.AlMohtaref.Domain.Enums;
using static System.Net.Mime.MediaTypeNames;

namespace CRM.AlMohtaref.Domain.Entities.Contacts;

public class Contact : Person
{
    public Guid Id { get; private set; }

    public string PhoneNumber { get; private set; }


    // students that have this contact as their guardian
    public ICollection<Student> Students { get; private set; }

    public ICollection<ContactTag> ContactTags { get; private set; }

    public ICollection<Note> Notes { get; set; } = new List<Note>();

    private Contact()
    {
        PhoneNumber = string.Empty;
        Students = new List<Student>();
        ContactTags = new List<ContactTag>();
    }

    public Contact(string phoneNumber) : this()
    {
        PhoneNumber = phoneNumber;
    }

    public Contact(string phoneNumber, string? fullName, Guid? createdByUserId) : this(phoneNumber)
    {
        FullName = fullName;
        CreatedByUserId = createdByUserId;
    }

    public Student AddStudent(string? fullName, Guid? createdByUserId)
    {
        var student = new Student(fullName, createdByUserId);
        Students.Add(student);
        return student;
    }

    public void AddTag(Guid tagId)
    {
        if (ContactTags.Any(t => t.TagId == tagId))
            return;

        ContactTags.Add(new ContactTag(tagId));
    }

    public void FillNameIfEmpty(string? fullName)
    {
        if (string.IsNullOrWhiteSpace(FullName) && !string.IsNullOrWhiteSpace(fullName))
            FullName = fullName;
    }


    public void UpdateProfile(string fullName, string phoneNumber)
    {
        FullName = fullName;
        PhoneNumber = phoneNumber;
    }

    public void SynchronizeTags(IEnumerable<Guid> tagIds)
    {
        var requestedTagIds = tagIds.Distinct().ToHashSet();


        foreach (var existingTag in ContactTags.ToList())
        {
            if (!requestedTagIds.Remove(existingTag.TagId))
                ContactTags.Remove(existingTag);
        }

        foreach (var tagId in requestedTagIds)
        {
            ContactTags.Add(new ContactTag(Guid.NewGuid(), Id, tagId));
        }
    }

}