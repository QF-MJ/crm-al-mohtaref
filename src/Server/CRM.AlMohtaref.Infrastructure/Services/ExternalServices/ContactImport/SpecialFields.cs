namespace CRM.AlMohtaref.Infrastructure.Services.ExternalServices.ContactImport;

// Field names (Fields.Name) handled by the import itself, never by reflection.
// Every other field is a property path resolved by IFieldBinder or LeadFieldBinder.
public static class SpecialFields
{
    // The cell holds a platform NAME ("fb", "Instagram"...); the import turns it into the
    // PlatformCampaign of the campaign (an id). Nothing is written by reflection.
    public const string Platform = "Platform";

    public static bool IsPlatform(string? fieldName)
    {
        return string.Equals(fieldName?.Trim(), Platform, StringComparison.OrdinalIgnoreCase);
    }
}