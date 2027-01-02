using System.ComponentModel;

namespace CRM.AlMohtaref.Domain.Enums;

public enum IssueType
{
    [Description("دورة")]
    Course = 1,

    [Description("مجموعة")]
    Group = 2,

    [Description("مدرب")]
    Instructor = 3,

    [Description("جلسة")]
    Session = 4,

    [Description("اشتراك")]
    Subscription = 5,

    [Description("دفعة مالية")]
    Payment = 6,

    [Description("طالب")]
    Student = 7
}
