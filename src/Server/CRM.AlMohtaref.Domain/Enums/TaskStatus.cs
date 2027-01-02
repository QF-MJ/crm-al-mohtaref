using System.ComponentModel;

namespace CRM.AlMohtaref.Domain.Enums;

public enum TaskStatus
{
    [Description("قيد الانتظار")]
    Pending = 1,

    [Description("قيد التنفيذ")]
    InProgress = 2,

    [Description("مكتملة")]
    Completed = 3,

    [Description("ملغاة")]
    Cancelled = 4,

    [Description("معلقة")]
    OnHold = 5
}
