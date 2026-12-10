namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Targets;

// What DataSeeder should seed. Combine flags: SeedTargets.Field | SeedTargets.Question
// or set the environment variable SEED_ENTITIES="Field,QuestionConfiguration,Question" at deployment.
// Nothing set = All.
[Flags]
public enum SeedTargets
{
    None = 0,

    // AutoSeeder: every entity that has no seeder of its own (Tag, Campaign, User, ...)
    General = 1 << 0,

    Field = 1 << 1,
    QuestionConfiguration = 1 << 2,
    Question = 1 << 3,
    Option = 1 << 4,
    OptionTag = 1 << 5,
    OptionSet = 1 << 6,
    OptionSetItem = 1 << 7,
    QuestionSheet = 1 << 8,

    // the eight question entities, in dependency order
    QuestionData = Field | QuestionConfiguration | Question | Option | OptionTag | OptionSet | OptionSetItem | QuestionSheet,

    All = General | QuestionData
}
