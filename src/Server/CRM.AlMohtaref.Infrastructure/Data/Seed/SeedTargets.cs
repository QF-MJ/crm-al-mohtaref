namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// What DataSeeder should seed. Combine flags or set SEED_ENTITIES to a comma-separated list.
[Flags]
public enum SeedTargets
{
    None = 0,
    General = 1 << 0,
    Field = 1 << 1,
    QuestionConfiguration = 1 << 2,
    Question = 1 << 3,
    Option = 1 << 4,
    OptionTag = 1 << 5,
    OptionSet = 1 << 6,
    OptionSetItem = 1 << 7,
    QuestionSheet = 1 << 8,
    Campaign = 1 << 9,
    Platform = 1 << 10,
    PlatformCampaign = 1 << 11,
    Sheet = 1 << 12,

    QuestionData = Field | QuestionConfiguration | Question | Option | OptionTag | OptionSet | OptionSetItem | QuestionSheet,
    CampaignData = Campaign | Platform | PlatformCampaign | Sheet,
    All = General | QuestionData | CampaignData
}
