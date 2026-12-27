using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Domain.Extensions
{
    public static class EnumExtensions
    {
        public static string ToRoleString(this Role role)
        {
            return role switch
            {
                Role.Manager => "مدير",
                Role.Employee => "موظف",
                _ => role.ToString()
            };
        }

        public static string ToLeadStatusString(this LeadStatus status)
        {
            return status switch
            {
                LeadStatus.New => "جديد",
                LeadStatus.Contacting => "جاري التواصل",
                LeadStatus.ContactFailed => "فشل التواصل",
                LeadStatus.Responded => "تم الرد",
                LeadStatus.FollowingUp => "جاري المتابعة",
                LeadStatus.FollowUpFailed => "فشلت المتابعة",
                LeadStatus.Confirming => "قيد التثبيت",
                LeadStatus.Confirmed => "مثبّت",
                LeadStatus.Assigning => "قيد التسكين",
                LeadStatus.Assigned => "تم التسكين",
                LeadStatus.Interested => "مهتم",
                LeadStatus.WaitingForPayment => "بانتظار الدفع",
                LeadStatus.ContactLater => "تواصل لاحقاً",
                LeadStatus.ThinkingTime => "وقت للتفكير",
                LeadStatus.TimeObjection => "اعتراض الوقت",
                LeadStatus.NeedsDiscount => "يحتاج خصم",
                LeadStatus.NeedsInstallment => "يحتاج تقسيط",
                LeadStatus.NextCourse => "دورة قادمة",
                _ => status.ToString()
            };
        }

        public static string ToTaskTypeString(this TaskType taskType)
        {
            return taskType switch
            {
                TaskType.Normal => "مهمة عادية",
                TaskType.Issue => "مشكلة",
                TaskType.Campaign => "حملة",
                TaskType.Contact => "تواصل",
                TaskType.FollowUp => "متابعة",
                TaskType.Confirmation => "تثبيت",
                TaskType.Placement => "تسكين",
                TaskType.SubTask => "مهمة فرعية",
                _ => taskType.ToString()
            };
        }

        public static string ToTaskStatusString(this TaskStatus taskStatus)
        {
            return taskStatus switch
            {
                TaskStatus.Pending => "قيد الانتظار",
                TaskStatus.InProgress => "قيد التنفيذ",
                TaskStatus.Completed => "مكتملة",
                TaskStatus.Cancelled => "ملغاة",
                TaskStatus.OnHold => "معلقة",
                _ => taskStatus.ToString()
            };
        }

        public static string ToArabicName(this CampaignStatus status) => status switch
        {
            CampaignStatus.New => "جديدة",
            CampaignStatus.Approved => "معتمدة",
            CampaignStatus.InProgress => "قيد التنفيذ",
            CampaignStatus.Completed => "مكتملة",
            CampaignStatus.NeedsModification => "تحتاج إلى تعديل",
            CampaignStatus.Cancelled => "ملغاة",
            CampaignStatus.Rejected => "مرفوضة",
            _ => "غير معروف"
        };

        public static string ToNoteSourceString(this NoteSource source)
        {
            return source switch
            {
                NoteSource.User => "ملاحظة موظف",
                NoteSource.Contact => "على لسان العميل",
                _ => "غير محدد"
            };
        }


        public static string ToIssueEscalationLevelString(this IssueEscalationLevel level)
        {
            return level switch
            {
                IssueEscalationLevel.None => "غير مصعّدة",
                IssueEscalationLevel.CustomerServiceManager => "مصعّدة لمدير خدمة العملاء",
                IssueEscalationLevel.Administration => "مصعّدة للإدارة",
                _ => level.ToString()
            };
        }

        public static string ToIssueTypeString(this IssueType issueType) => issueType switch
        {
            IssueType.Course => "دورة",
            IssueType.Group => "مجموعة",
            IssueType.Instructor => "مدرب",
            IssueType.Session => "جلسة",
            IssueType.Subscription => "اشتراك",
            IssueType.Payment => "دفعة مالية",
            IssueType.Student => "طالب",
            _ => "غير معروف"
        };

        public static string ToIssueStatusString(this IssueStatus status)
        {
            return status switch
            {
                IssueStatus.Open => "مفتوحة",
                IssueStatus.InProgress => "قيد المعالجة",
                IssueStatus.Resolved => "تم الحل",
                IssueStatus.Closed => "مغلقة",
                _ => status.ToString()
            };
        }
    }
}
