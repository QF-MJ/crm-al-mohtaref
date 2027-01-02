using System.ComponentModel;

namespace CRM.AlMohtaref.Domain.Enums;

public enum TaskType
{
    [Description("مهمة عادية")]
    Normal = 1,

    [Description("مشكلة")]
    Issue = 2,

    [Description("حملة")]
    Campaign = 3,

    [Description("تواصل")]
    Contact = 4,

    [Description("دفع")]
    Payment = 5,

    [Description("تسكين")]
    Placement = 6,

    [Description("مهمة فرعية")]
    SubTask = 8
}
