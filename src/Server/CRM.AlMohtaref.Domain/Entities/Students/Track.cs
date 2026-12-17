using CRM.AlMohtaref.Domain.Entities.Campaigns;

namespace CRM.AlMohtaref.Domain.Entities.Students;

public class Track
{
    public Guid Id { get; private set; }

    public string Name { get; private set; }

    public ICollection<Campaign> Campaigns { get; private set; }

    public ICollection<Course> Courses { get; private set; }


    private Track()
    {
        Name = string.Empty;
        Campaigns = new List<Campaign>();
        Courses = new List<Course>();
    }

    public Track(string name) : this()
    {
        Name = name;
    }
}