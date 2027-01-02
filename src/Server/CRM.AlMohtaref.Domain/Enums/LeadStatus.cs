using System.ComponentModel;

namespace CRM.AlMohtaref.Domain.Enums;

public enum LeadStatus
{
    [Description("جديد")]
    New = 1,

    [Description("مهتم")]
    Interested = 2,

    [Description("طلب وقت للتفكير")]
    ThinkingTime = 3,

    [Description("قيد التفاوض")]
    Negotiating = 4,

    [Description("أخذ تجربة")]
    TrialTaken = 5,

    [Description("اعتذار مطلق")]
    Declined = 6,

    [Description("تم التثبيت")]
    Confirmed = 7,

    [Description("تم التسكين")]
    Assigned = 8,

    [Description("رقم خاطئ")]
    WrongNumber = 9,

    [Description("دورة أخرى")]
    NextCourse = 10,

    [Description("تفاصيل واتس")]
    WhatsAppDetails = 11
}
