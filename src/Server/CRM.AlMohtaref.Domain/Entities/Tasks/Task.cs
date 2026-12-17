using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Entities.Issues;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Domain.Entities.Tasks;

public class Task
{
    public Guid Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }


    
    public TaskType TaskType { get; set; }

    public TaskStatus TaskStatus { get; set; }

    
    public DateTime StartTime { get; set; }

    public DateTime EndTime { get; set; }

    
    public Guid? ParentTaskId { get; set; }

    public Task? ParentTask { get; set; }

    public ICollection<Task> SubTasks { get; set; } = new List<Task>();

    public Campaign? Campaign { get; set; }

    public Guid CreatedByUserId { get; set; }

    public User CreatedByUser { get; set; } = null!;

    
    public Guid AssignedToUserId  { get; set; }

    public User AssignedToUser { get; set; }

    
    public ICollection<StudentTask> StudentTasks { get; set; } = new List<StudentTask>();

    public Issue? Issue { get; private set; }


    public void Update(string title, string? description, TaskStatus taskStatus, DateTime startTime, DateTime endTime, Guid assignedToUserId)
    {
        Title = title;
        Description = description;
        TaskStatus = taskStatus;
        StartTime = startTime;
        EndTime = endTime;
        AssignedToUserId = assignedToUserId;
    }

    public static Task Create(string title, string? description, TaskType taskType, TaskStatus taskStatus,
        DateTime startTime, DateTime endTime, Guid createdByUserId, Guid assignedToUserId,  Guid? parentTaskId = null)
    {
        return new Task
        {
            Id = Guid.NewGuid(),
            Title = title,
            Description = description,
            TaskType = taskType,
            TaskStatus = taskStatus,
            StartTime = startTime,
            EndTime = endTime,
            CreatedByUserId = createdByUserId,
            AssignedToUserId = assignedToUserId,
            ParentTaskId = parentTaskId
        };
    }

    public void AddStudents(IEnumerable<Guid> studentIds)
    {
        var existingIds = StudentTasks.Select(st => st.StudentId).ToHashSet();

        foreach (var studentId in studentIds.Distinct())
        {
            if (!existingIds.Contains(studentId))
            {
                StudentTasks.Add(StudentTask.Create(Id, studentId));
            }
        }
    }

}
