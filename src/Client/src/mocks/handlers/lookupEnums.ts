import type { EnumItem } from '@/features/lookups'

// Same values and labels as Domain/Enums in the backend
const items = (...entries: [id: number, name: string, arabicName: string][]): EnumItem[] =>
  entries.map(([id, name, arabicName]) => ({ id, name, arabicName }))

export const lookupEnums = {
  campaignStatuses: items(
    [1, 'New', 'جديدة'],
    [2, 'Approved', 'معتمدة'],
    [3, 'InProgress', 'قيد التنفيذ'],
    [4, 'Completed', 'مكتملة'],
    [5, 'NeedsModification', 'تحتاج إلى تعديل'],
    [6, 'Cancelled', 'ملغاة'],
    [7, 'Rejected', 'مرفوضة'],
  ),
  contactStatuses: items(
    [1, 'None', 'لا يوجد'],
    [2, 'NoAnswer', 'لم يرد'],
    [3, 'Contacted', 'تم التواصل'],
    [4, 'CallLater', 'اتصال لاحقاً'],
    [5, 'Contacting', 'قيد التواصل'],
  ),
  issueEscalationLevels: items(
    [1, 'None', 'غير مصعّدة'],
    [2, 'CustomerServiceManager', 'مصعّدة لمدير خدمة العملاء'],
    [3, 'Administration', 'مصعّدة للإدارة'],
  ),
  issueStatuses: items(
    [1, 'Open', 'مفتوحة'],
    [2, 'InProgress', 'قيد المعالجة'],
    [3, 'Resolved', 'تم الحل'],
    [4, 'Closed', 'مغلقة'],
  ),
  issueTypes: items(
    [1, 'Course', 'دورة'],
    [2, 'Group', 'مجموعة'],
    [3, 'Instructor', 'مدرب'],
    [4, 'Session', 'جلسة'],
    [5, 'Subscription', 'اشتراك'],
    [6, 'Payment', 'دفعة مالية'],
    [7, 'Student', 'طالب'],
  ),
  leadStatuses: items(
    [1, 'New', 'جديد'],
    [2, 'Interested', 'مهتم'],
    [3, 'ThinkingTime', 'طلب وقت للتفكير'],
    [4, 'Negotiating', 'قيد التفاوض'],
    [5, 'TrialTaken', 'أخذ تجربة'],
    [6, 'Declined', 'اعتذار مطلق'],
    [7, 'Confirmed', 'تم التثبيت'],
    [8, 'Assigned', 'تم التسكين'],
    [9, 'WrongNumber', 'رقم خاطئ'],
    [10, 'NextCourse', 'دورة أخرى'],
    [11, 'WhatsAppDetails', 'تفاصيل واتس'],
  ),
  noteSources: items([1, 'User', 'ملاحظة موظف'], [2, 'Contact', 'على لسان العميل']),
  paymentStatuses: items(
    [1, 'Unpaid', 'غير مدفوع'],
    [2, 'PartiallyPaid', 'مدفوع جزئياً'],
    [3, 'PendingRemainingPayment', 'بانتظار استكمال الدفع'],
    [4, 'Paid', 'مدفوع بالكامل'],
  ),
  questionTargets: items(
    [1, 'Student', 'طالب'],
    [2, 'Contact', 'عميل محتمل'],
    [3, 'None', 'غير محدد'],
  ),
  questionTypes: items(
    [1, 'Text', 'نص'],
    [2, 'Choice', 'اختيار واحد'],
    [3, 'MultipleChoice', 'اختيار متعدد'],
    [4, 'Boolean', 'نعم / لا'],
    [5, 'Skip', 'تخطي'],
  ),
  roles: items([1, 'Manager', 'مدير'], [2, 'Employee', 'موظف']),
  taskStatuses: items(
    [1, 'Pending', 'قيد الانتظار'],
    [2, 'InProgress', 'قيد التنفيذ'],
    [3, 'Completed', 'مكتملة'],
    [4, 'Cancelled', 'ملغاة'],
    [5, 'OnHold', 'معلقة'],
  ),
  taskTypes: items(
    [1, 'Normal', 'مهمة عادية'],
    [2, 'Issue', 'مشكلة'],
    [3, 'Campaign', 'حملة'],
    [4, 'Contact', 'تواصل'],
    [5, 'Payment', 'دفع'],
    [6, 'Placement', 'تسكين'],
    [8, 'SubTask', 'مهمة فرعية'],
  ),
}
