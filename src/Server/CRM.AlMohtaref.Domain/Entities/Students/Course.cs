using CRM.AlMohtaref.Domain.Entities.Users;

namespace CRM.AlMohtaref.Domain.Entities.Students;

public class Course
{
    public Guid Id { get; private set; }

    public string Name { get; private set; }

    public DateOnly StartTime { get; private set; }

    public DateOnly EndTime { get; private set; }

    public decimal Fees { get; private set; }


    public Guid TrackId { get; private set; }

    public int MaxCapacity { get; private set; }

    public Track Track { get; private set; }

    public ICollection<Enrollment> Enrollments { get; private set; }

    private Course()
    {
        Name = string.Empty;
        Track = null!;
        Enrollments = new List<Enrollment>();
    }

    public Course(string name, DateOnly startTime, DateOnly endTime, decimal fees, Guid trackId, int maxCapacity)
        : this()
    {
        Name = name;
        StartTime = startTime;
        EndTime = endTime;
        Fees = fees;
        TrackId = trackId;
        MaxCapacity = maxCapacity;
    }

    public void UpdateDetails(string name, DateOnly startTime, DateOnly endTime, decimal fees, Guid trackId, int maxCapacity)
    {
        Name = name;
        StartTime = startTime;
        EndTime = endTime;
        Fees = fees;
        TrackId = trackId;
        MaxCapacity = maxCapacity;
    }
}
