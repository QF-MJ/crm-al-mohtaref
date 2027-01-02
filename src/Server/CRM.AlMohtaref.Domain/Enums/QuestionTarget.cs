using System.ComponentModel;

namespace CRM.AlMohtaref.Domain.Enums;

public enum QuestionTarget
{
    [Description("طالب")]
    Student = 1,

    [Description("عميل محتمل")]
    Contact = 2,

    [Description("غير محدد")]
    None = 3
}
