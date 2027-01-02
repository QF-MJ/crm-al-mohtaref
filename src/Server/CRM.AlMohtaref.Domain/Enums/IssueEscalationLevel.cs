using System.ComponentModel;

namespace CRM.AlMohtaref.Domain.Enums;

public enum IssueEscalationLevel
{
    [Description("غير مصعّدة")]
    None = 1,

    [Description("مصعّدة لمدير خدمة العملاء")]
    CustomerServiceManager = 2,

    [Description("مصعّدة للإدارة")]
    Administration = 3
}
