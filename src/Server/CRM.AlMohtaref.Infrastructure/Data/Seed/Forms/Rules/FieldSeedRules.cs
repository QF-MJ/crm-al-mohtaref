using CRM.AlMohtaref.Infrastructure.Services.ExternalServices.ContactImport;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;

internal sealed record FieldRule(string DisplayName, string QuestionText);

internal static class FieldSeedRules
{
    // key = Field.Name (the property path, e.g. "Student.CampaignLeads.Status"). QuestionConfiguration and Question rules refer to these keys.
    // Every field listed here also gets its own Text QuestionConfiguration (see QuestionConfigurationSeedRules).
    public static readonly Dictionary<string, FieldRule> Fields = new()
    {
        ["Contact.FullName"]    = new("اسم ولي الأمر",  "اسم ولي الأمر؟"),
        ["Contact.PhoneNumber"] = new("رقم الهاتف",     "رقم الهاتف؟"),
        ["Student.FullName"]    = new("اسم الطفل",      "اسم الطفل؟"),
        ["Student.CampaignLeads.Status"] = new("حالة العميل", "lead_status"),

        // other branch: replace the "Platform" line above with this one
        [SpecialFields.Platform] = new("المنصة", "platform"),
    };
}
