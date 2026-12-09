using CRM.AlMohtaref.Application.Common.Fields;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Infrastructure.ExternalServices.ContactImport;

// Header row + configured questions -> SheetMap. Runs once per sheet.
// A Text question with a field path ("Contact.FullName") is bound through IFieldBinder:
// a new field in the DB works with no code change.
public sealed class SheetMappingService(IFieldBinder binder) : ISheetMappingService
{
    private static readonly HashSet<string> PlatformHeaders = new()
    {
        Key("platform"), Key("المنصة")
    };

    public SheetMap Build(IReadOnlyList<string> headers, IReadOnlyList<QuestionMappingDto> mappings)
    {
        var index = new Dictionary<string, int>();
        var platformColumn = -1;

        for (var i = 0; i < headers.Count; i++)
        {
            var key = Key(headers[i]);
            if (key.Length == 0) continue;

            if (platformColumn < 0 && PlatformHeaders.Contains(key))
            {
                platformColumn = i;
                continue;
            }

            index.TryAdd(key, i);
        }

        var columns = new List<ColumnMapping>(mappings.Count);

        foreach (var question in mappings)
        {
            if (!index.TryGetValue(Key(question.QuestionText), out var column))
                continue;

            var mapped = CreateColumn(column, question);
            if (mapped != null)
                columns.Add(mapped);
        }

        return new SheetMap(columns, platformColumn);
    }

    private ColumnMapping? CreateColumn(int column, QuestionMappingDto question)
    {
        if (question.Type == QuestionType.Text)
        {
            if (string.IsNullOrWhiteSpace(question.FieldName))
                return null;

            var binding = binder.Resolve(question.FieldName);
            return new ColumnMapping(column, question, KindOf(binding), binding);
        }

        return question.Options.Count == 0
            ? null
            : new ColumnMapping(column, question, ColumnKind.Options, null);
    }

    private static ColumnKind KindOf(FieldBinding binding)
    {
        if (binding.EntityType == typeof(Contact) && binding.PropertyName == nameof(Contact.PhoneNumber))
            return ColumnKind.Phone;

        if (binding.PropertyName == nameof(Person.FullName))
            return binding.EntityType == typeof(Contact) ? ColumnKind.ContactName : ColumnKind.StudentName;

        return ColumnKind.Field;
    }

    // "اسم ولي الأمر؟" and "اسم_ولي_الامر" are the same header
    private static string Key(string? text)
    {
        var s = ImportNormalizer.NormalizeName(text)
            .Replace('_', ' ')
            .Replace("?", string.Empty)
            .Replace("؟", string.Empty)
            .Replace(":", string.Empty);

        return ImportNormalizer.CleanText(s);
    }
}
