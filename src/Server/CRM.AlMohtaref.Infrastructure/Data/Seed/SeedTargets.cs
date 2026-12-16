
namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// What DataSeeder should seed.
// Combine flags, for example:
// SeedTargets.Field | SeedTargets.Question
//
// Or set the environment variable:
// SEED_ENTITIES="Field,QuestionConfiguration,Question"
//
// Nothing set = All.
[Flags]
public enum SeedTargets
{
    None = 0,

    // AutoSeeder: every entity that has no dedicated seeder.
    // Examples: Tag, User, departments, students, leads, etc.
    General = 1 << 0,

    // Question-related entities
    Field = 1 << 1,
    QuestionConfiguration = 1 << 2,
    Question = 1 << 3,
    Option = 1 << 4,
    OptionTag = 1 << 5,
    OptionSet = 1 << 6,
    OptionSetItem = 1 << 7,
    QuestionSheet = 1 << 8,

    // Campaign-related entities
    Platform = 1 << 9,
    Campaign = 1 << 10,
    PlatformCampaign = 1 << 11,
    Sheet = 1 << 12,

    // Task-related entities
    Task = 1 << 13,
    StudentTask = 1 << 14,
    Issue = 1 << 15,

    // Campaign data seeded intentionally, in dependency order.
    CampaignData = Platform | Campaign | PlatformCampaign | Sheet,

    // Question entities, in dependency order.
    QuestionData =
        Field |
        QuestionConfiguration |
        Question |
        Option |
        OptionTag |
        OptionSet |
        OptionSetItem |
        QuestionSheet,

    // Task entities.
    TaskData = Task | StudentTask | Issue,

    // Everything.
    All = General | CampaignData | QuestionData | TaskData
}
