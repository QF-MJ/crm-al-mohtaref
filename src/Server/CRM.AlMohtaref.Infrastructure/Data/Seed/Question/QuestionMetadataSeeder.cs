using CRM.AlMohtaref.Domain.Entities.Questions;
using CRM.AlMohtaref.Infrastructure.ExternalServices.ContactImport;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

// Seeds only the reusable Field definitions and their QuestionConfiguration records.
// It is additive: existing records are preserved and only missing records are inserted.
//
// Field <-> QuestionConfiguration is one-to-one (unique FieldId): a field gets ONE configuration.
// The import never reads the target of a Text question (the field path decides the entity),
// so moving a field to another target later changes nothing in the import.
internal sealed class QuestionMetadataSeeder
{
    private sealed record FieldDefinition(string Name, string DisplayName);

    private static readonly FieldDefinition[] FieldDefinitions =
    {
        new("Contact.FullName", "اسم ولي الأمر"),
        new("Contact.PhoneNumber", "رقم الهاتف"),
        new("Student.FullName", "اسم الطفل"),
        new("Student.CampaignLeads.Status", "حالة العميل"),
        new(SpecialFields.Platform, "المنصة")
    };

    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public QuestionMetadataSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var fields = await SeedFieldsAsync();
        await SeedQuestionConfigurationsAsync(fields);

        _db.ChangeTracker.Clear();
    }

    private async Task<Dictionary<string, Field>> SeedFieldsAsync()
    {
        var existingRows = await _db.Set<Field>().ToListAsync(_ct);
        var result = existingRows
            .GroupBy(x => x.Name, StringComparer.Ordinal)
            .ToDictionary(x => x.Key, x => x.First(), StringComparer.Ordinal);

        var created = 0;
        foreach (var definition in FieldDefinitions)
        {
            if (result.ContainsKey(definition.Name))
                continue;

            var field = new Field(definition.Name, definition.DisplayName);
            _db.Set<Field>().Add(field);
            result.Add(definition.Name, field);
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        Console.WriteLine("[seed-question-metadata] Field: " + created + " new rows");
        return result;
    }

    private async Task SeedQuestionConfigurationsAsync(Dictionary<string, Field> fields)
    {
        var existing = await _db.Set<QuestionConfiguration>().ToListAsync(_ct);

        var keys = existing
            .Select(x => (x.Type, x.Target, x.FieldId))
            .ToHashSet();

        var usedFieldIds = existing
            .Where(x => x.FieldId != null)
            .Select(x => x.FieldId!.Value)
            .ToHashSet();

        var wanted = new List<(QuestionType Type, QuestionTarget? Target, Guid? FieldId)>
        {
            // Text answers: one configuration per field
            (QuestionType.Text, QuestionTarget.Contact, fields["Contact.FullName"].Id),
            (QuestionType.Text, QuestionTarget.Contact, fields["Contact.PhoneNumber"].Id),
            (QuestionType.Text, QuestionTarget.Student, fields["Student.FullName"].Id),
            (QuestionType.Text, QuestionTarget.Student, fields["Student.CampaignLeads.Status"].Id),
            (QuestionType.Text, QuestionTarget.None, fields[SpecialFields.Platform].Id)
        };

        // Choice-like configurations are target-specific.
        foreach (var target in new[] { QuestionTarget.Student, QuestionTarget.Contact })
        {
            wanted.Add((QuestionType.Choice, target, null));
            wanted.Add((QuestionType.MultipleChoice, target, null));
            wanted.Add((QuestionType.Boolean, target, null));
        }

        // Skip is a global configuration and has no target.
        wanted.Add((QuestionType.Skip, null, null));

        var created = 0;
        foreach (var key in wanted)
        {
            if (!keys.Add(key))
                continue;

            if (key.FieldId is Guid fieldId && !usedFieldIds.Add(fieldId))
            {
                Console.WriteLine("[seed-question-metadata] skipped: field " + fieldId + " already has a configuration (one-to-one)");
                continue;
            }

            _db.Set<QuestionConfiguration>().Add(
                new QuestionConfiguration(key.Type, key.Target, key.FieldId));
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        Console.WriteLine("[seed-question-metadata] QuestionConfiguration: " + created + " new rows");
    }
}