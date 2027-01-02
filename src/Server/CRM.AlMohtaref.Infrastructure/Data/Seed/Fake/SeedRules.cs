using CRM.AlMohtaref.Infrastructure.Data.Seed.Campaigns.Rules;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Departments;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Tags;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Tracks;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// Rules of the FAKE data only (AutoSeeder).
// Keys are the entity CLR class names (Department, Role, Track, Tag ...).
internal static class SeedRules
{
    // password of every fake user, hashed with your own PasswordHasher
    public const string PlainPassword = "12345678";

    // filler text for descriptions / notes (kept here so AutoSeeder.cs holds no Arabic text)
    public const string SampleText = "بيانات تجريبية";

    public const int DefaultRows = 20;

    // rows per entity (default = DefaultRows). The generator may raise a number when
    // a one-to-one relation needs more parents (e.g. Person must cover User + Contact + Student).
    // Task / StudentTask / Issue are not listed: they have their own seeders (Tasks, StudentTasks, Issues folders).
    public static readonly Dictionary<string, int> RowCounts = new()
    {
        ["User"] = 25,
        ["Contact"] = 30,
        ["Student"] = 45,
        ["Campaign"] = 10,
        ["CampaignLead"] = 45,
        ["UserPermission"] = 35,

        ["Note"] = 0,
        ["Enrollment"] = 0,
        ["Payment"] = 0
    };

    // parent chosen by its Name for the FIRST row of an entity ("Entity.FkProperty" -> parent Name).
    // Row 0 of User is the admin, so its permission is: manager in the administration department.
    public static readonly Dictionary<string, string> FirstRow = new()
    {
        ["UserPermission.RoleId"] = "مدير",
        ["UserPermission.DepartmentId"] = "الإدارة"
    };

    // combination (role + department) that ONLY row 0 may have (the admin).
    // Any other row that would get it keeps its role and moves to another department.
    public static readonly (string Entity, string RoleFk, string RoleName, string DepartmentFk, string DepartmentName)[] FirstRowOnly =
    {
        ("UserPermission", "RoleId", "مدير", "DepartmentId", "الإدارة")
    };

    // the constant lists live with their entities; AutoSeeder reads them in this order
    public static readonly Dictionary<string, string[]> Lookups = new()
    {
        ["Department"] = DepartmentSeedRules.Names,
        ["Track"] = TrackSeedRules.Names,
        ["Tag"] = TagSeedRules.Names,
        ["Platform"] = PlatformSeedRules.Platforms
    };

    public static readonly Dictionary<string, string[]> Titles = new()
    {
        ["Campaign"] = new[]
        {
            "برمجة_2026_01_15",
            "انجليزي_2026_02_03",
            "برمجة_2026_03_22",
            "انجليزي_2026_04_10",
            "برمجة_2026_05_28",
            "انجليزي_2026_06_17",
            "برمجة_2026_07_05",
            "انجليزي_2026_08_24",
            "برمجة_2026_09_11",
            "انجليزي_2026_10_30"
        }
    };
}
