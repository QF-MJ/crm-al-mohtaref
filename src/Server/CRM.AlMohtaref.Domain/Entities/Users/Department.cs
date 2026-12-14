using CRM.AlMohtaref.Domain.Entities.Tasks;

namespace CRM.AlMohtaref.Domain.Entities.Users;

public class Department
{
    public Guid Id { get; private set; }
    public string Name { get; private set; }
    public ICollection<UserPermission> UserPermissions { get; private set; }

    private Department()
    {
        Id = Guid.NewGuid();
        Name = string.Empty;
        UserPermissions = new List<UserPermission>();
    }

    public Department(string name) : this()
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("اسم القسم لا يمكن أن يكون فارغاً", nameof(name));

        Name = name;
    }

    public static bool IsTaskTypeAllowed(TaskType type, string departmentName)
    {
        if (type is TaskType.Normal or TaskType.SubTask)
            return true;

        return departmentName.Trim() switch
        {
            "المبيعات" => type is TaskType.Contact
                               or TaskType.FollowUp
                               or TaskType.Confirmation
                               or TaskType.Placement,
            "التسويق" => type is TaskType.Campaign,
            "خدمة العملاء" => type is TaskType.Issue,
            "الإدارة" or "التوجيه الأكاديمي" => false,
            _ => false
        };
    }
}
