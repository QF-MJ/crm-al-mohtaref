using CRM.AlMohtaref.Domain.Entities.Contacts;

namespace CRM.AlMohtaref.Domain.Entities.Tasks;

public class StudentTask
{
    public Guid Id { get; set; }

    
    public Guid TaskId { get; set; }
    
    public Task Task { get; set; } = null!;

    
    public Guid StudentId { get; set; }

    public Student Student { get; set; } = null!;

    public static StudentTask Create(Guid taskId, Guid studentId)
    {
        return new StudentTask
        {
            Id = Guid.NewGuid(),
            TaskId = taskId,
            StudentId = studentId
        };
    }

}
