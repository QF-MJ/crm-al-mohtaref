using System.ComponentModel;

namespace CRM.AlMohtaref.Domain.Enums;

public enum CampaignStatus
{
    [Description("جديدة")]
    New = 1,
    [Description("معتمدة")]
    Approved = 2,
    [Description("قيد التنفيذ")]
    InProgress = 3,
    [Description("مكتملة")]
    Completed = 4,
    [Description("تحتاج إلى تعديل")]
    NeedsModification = 5,
    [Description("ملغاة")]
    Cancelled = 6,
    [Description("مرفوضة")]
    Rejected = 7
}
