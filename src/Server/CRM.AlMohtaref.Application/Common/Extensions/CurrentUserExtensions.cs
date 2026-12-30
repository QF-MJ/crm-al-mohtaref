using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Common.Extensions;

public static class CurrentUserExtensions
{
    public static void EnsureCanManageTaskType(this ICurrentUserService currentUser, TaskType taskType)
    {
        if (taskType == TaskType.Normal || currentUser.IsAdministrationManager())
            return;

        bool isAllowed = taskType switch
        {
            TaskType.Campaign => currentUser.IsDepartmentManager("التسويق"),
            TaskType.Issue => currentUser.IsDepartmentMember("خدمة العملاء"),
            TaskType.Contact or TaskType.Payment => currentUser.IsDepartmentManager("المبيعات"),
            TaskType.Placement => currentUser.IsDepartmentMember("المبيعات"),
            _ => false
        };

        if (!isAllowed)
            throw new ForbiddenException("لا تملك الصلاحيات الكافية للقيام بهذا الإجراء على هذا النوع من المهام");
    }

    public static void EnsureAllowedForCustomerStatus(this TaskType taskType, ContactStatus? contactStatus, PaymentStatus? paymentStatus)
    {
        bool isAllowed = taskType switch
        {
            TaskType.Contact => contactStatus is ContactStatus.None or ContactStatus.CallLater,
            TaskType.Payment => paymentStatus is PaymentStatus.Unpaid or PaymentStatus.PartiallyPaid,
            _ => false
        };

        if (!isAllowed)
            throw new BadRequestException("لا يمكن إنشاء هذا النوع من المهام بناءً على حالة التواصل أو الدفع الحالية");
    }
}
