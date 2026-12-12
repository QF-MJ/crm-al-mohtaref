namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// What DataSeeder seeds. Choose with the SEED_ENTITIES environment variable (names separated by commas) or by passing the value.
// The values of the task entities (1 << 13 ... 1 << 15) do not clash with the question / campaign entities of the other branch.
[Flags]
public enum SeedTargets
{
    None = 0,

    // everything AutoSeeder generates (users, departments, students, campaigns, leads ...)
    General = 1 << 0,

    Task = 1 << 13,
    StudentTask = 1 << 14,
    Issue = 1 << 15,

    TaskData = Task | StudentTask | Issue,

    All = General | TaskData
}
