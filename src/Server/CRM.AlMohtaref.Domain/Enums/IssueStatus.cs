using System.ComponentModel;

namespace CRM.AlMohtaref.Domain.Enums;

public enum IssueStatus
{
    [Description("مفتوحة")]
    Open = 1,

    [Description("قيد المعالجة")]
    InProgress = 2,

    [Description("تم الحل")]
    Resolved = 3,

    [Description("مغلقة")]
    Closed = 4
}
