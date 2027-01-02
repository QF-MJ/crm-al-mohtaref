using System.ComponentModel;

namespace CRM.AlMohtaref.Domain.Enums;

public enum PaymentStatus
{
    [Description("غير مدفوع")]
    Unpaid = 1,

    [Description("مدفوع جزئياً")]
    PartiallyPaid = 2,

    [Description("بانتظار استكمال الدفع")]
    PendingRemainingPayment = 3,

    [Description("مدفوع بالكامل")]
    Paid = 4
}
