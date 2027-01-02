namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Users;

internal static class AdminSeedRules
{
    public const string Account = "admin";
    public const string FullName = "مدير النظام";
    public const string Email = "admin@almohtaref.local";

    // must exist in DepartmentSeedRules.Names
    public const string Department = "الإدارة";

    // the admin password comes from this environment variable (never keep it in the code)
    public const string PasswordVariable = "SEED_ADMIN_PASSWORD";
}
