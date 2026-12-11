namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// What DataSeeder should seed. Combine flags: SeedTargets.Field | SeedTargets.Question
// or set the environment variable SEED_ENTITIES="Field,QuestionConfiguration,Question" at deployment.
// Nothing set = All.
[Flags]
public enum SeedTargets
{
    None = 0,

    // AutoSeeder: every entity that has no seeder of its own (Tag, User, the fake campaigns, ...)
    General = 1 << 0,

    Field = 1 << 1,
    QuestionConfiguration = 1 << 2,
    Question = 1 << 3,
    Option = 1 << 4,
    OptionTag = 1 << 5,
    OptionSet = 1 << 6,
    OptionSetItem = 1 << 7,
    QuestionSheet = 1 << 8,

    Platform = 1 << 9,
    Campaign = 1 << 10,
    PlatformCampaign = 1 << 11,
    Sheet = 1 << 12,

    // campaign data that is seeded on purpose (the campaign with a Google spreadsheet), in dependency order
    CampaignData = Platform | Campaign | PlatformCampaign | Sheet,

    // the eight question entities, in dependency order
    QuestionData = Field | QuestionConfiguration | Question | Option | OptionTag | OptionSet | OptionSetItem | QuestionSheet,

    All = General | CampaignData | QuestionData
}
