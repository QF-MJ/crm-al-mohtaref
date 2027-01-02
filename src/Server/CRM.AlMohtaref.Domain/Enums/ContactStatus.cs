using System.ComponentModel;

namespace CRM.AlMohtaref.Domain.Enums;

public enum ContactStatus
{
    [Description("لا يوجد")]
    None = 1,
    [Description("لم يرد")]
    NoAnswer = 2,
    [Description("تم التواصل")]
    Contacted = 3,
    [Description("اتصال لاحقاً")]
    CallLater = 4,
    [Description("قيد التواصل")]
    Contacting = 5
}
