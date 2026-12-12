using CRM.AlMohtaref.Application.Common.Fields;
using CRM.AlMohtaref.Domain.Entities.Academy;
using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

// How the answer of a column is used. Decided ONCE per sheet (not per row).
public enum ColumnKind
{
    Phone = 1,        // Contact.PhoneNumber: key for de-duplication
    ContactName = 2,  // Contact.FullName:    key for de-duplication
    StudentName = 3,  // Student.FullName:    key for de-duplication
    Field = 4,        // any other Text field, written through FieldBinding (path stored in the DB)
    Options = 5       // Choice / MultipleChoice / Boolean: option -> tags
}

public sealed class ColumnMapping
{
    public int ColumnIndex { get; }

    public ColumnKind Kind { get; }

    public QuestionMappingDto Question { get; }

    // only for Text columns with a field path
    public FieldBinding? Binding { get; }

    public QuestionTarget? Target => Question.Target;

    // option text -> tags to apply (built once per sheet, only for Options columns)
    public Dictionary<string, List<Guid>> OptionTags { get; }

    public ColumnMapping(int columnIndex, QuestionMappingDto question, ColumnKind kind, FieldBinding? binding)
    {
        ColumnIndex = columnIndex;
        Question = question;
        Kind = kind;
        Binding = binding;
        OptionTags = new Dictionary<string, List<Guid>>(StringComparer.OrdinalIgnoreCase);

        if (kind != ColumnKind.Options)
            return;

        foreach (var option in question.Options)
        {
            var key = Features.Contacts.ImportContacts.ImportNormalizer.CleanText(option.Text);
            if (key.Length == 0) continue;

            if (!OptionTags.TryGetValue(key, out var tags))
            {
                tags = new List<Guid>();
                OptionTags[key] = tags;
            }

            tags.AddRange(option.TagIds);
        }
    }
}

public sealed record SheetMap(List<ColumnMapping> Columns, int PlatformColumnIndex)
{
    public bool HasPhone => Columns.Any(c => c.Kind == ColumnKind.Phone);
}

public sealed record FieldValue(FieldBinding Binding, string Value);

public sealed record ParsedRow(
    int RowNumber,
    string? RawPhone,
    string? Phone,
    string? ContactName,
    string? StudentName,
    HashSet<Guid> ContactTagIds,
    HashSet<Guid> StudentTagIds,
    string? PlatformText,
    IReadOnlyList<FieldValue> Fields
)
{
    // Reasons found while parsing (invalid value, unknown option...). A row with errors is rejected with all of them.
    public IReadOnlyList<string> Errors { get; init; } = Array.Empty<string>();

    // Problems found while parsing optional answers (empty / unknown option / invalid value).
    // They never reject the row: each one becomes a warning of the imported student.
    public IReadOnlyList<string> Warnings { get; init; } = Array.Empty<string>();
    public bool HasStudentData =>
        StudentName != null
        || StudentTagIds.Count > 0
        || Fields.Any(f => f.Binding.EntityType == typeof(Student));
}