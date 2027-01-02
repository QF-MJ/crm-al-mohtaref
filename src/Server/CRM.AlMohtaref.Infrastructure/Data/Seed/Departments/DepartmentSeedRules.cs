namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Departments;

// Fixed departments. The names are used by Department.IsTaskTypeAllowed: do not rename them here only.
internal static class DepartmentSeedRules
{
    public static readonly string[] Names =
    {
        "المبيعات", "التسويق", "خدمة العملاء", "التوجيه الأكاديمي", "الإدارة"
    };
}
