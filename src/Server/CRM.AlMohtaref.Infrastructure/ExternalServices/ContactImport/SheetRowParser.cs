using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Infrastructure.ExternalServices.ContactImport;

// One row -> ParsedRow. No reflection here: field columns only carry a ready FieldBinding.
// Nothing is dropped silently: an invalid value or an unknown option becomes a row error
// (ParsedRow.Errors) and the row is rejected with it.
public sealed class SheetRowParser : ISheetRowParser
{
    private static readonly IReadOnlyList<FieldValue> NoFields = Array.Empty<FieldValue>();

    // ',' Arabic comma ';' Arabic semicolon
    private static readonly char[] Separators = { ',', '\u060C', ';', '\u061B', '|' };

    public ParsedRow Parse(SheetMap map, IReadOnlyList<string> cells, int rowNumber)
    {
        string? rawPhone = null, phone = null, contactName = null, studentName = null;
        var contactTags = new HashSet<Guid>();
        var studentTags = new HashSet<Guid>();
        List<FieldValue>? fields = null;
        var errors = new List<string>();

        foreach (var column in map.Columns)
        {
            var cell = column.ColumnIndex < cells.Count ? cells[column.ColumnIndex] : null;
            if (string.IsNullOrWhiteSpace(cell))
                continue;

            switch (column.Kind)
            {
                case ColumnKind.Phone:
                    if (rawPhone == null)
                    {
                        rawPhone = cell.Trim();
                        phone = ImportNormalizer.NormalizePhone(cell);
                    }
                    break;

                case ColumnKind.ContactName:
                    contactName ??= ImportNormalizer.CleanText(cell);
                    break;

                case ColumnKind.StudentName:
                    studentName ??= ImportNormalizer.CleanText(cell);
                    break;

                case ColumnKind.Field:
                    var value = ImportNormalizer.CleanText(cell);
                    if (column.Binding!.TryParse(value, out _))
                        (fields ??= new List<FieldValue>()).Add(new FieldValue(column.Binding, value));
                    else
                        errors.Add($"القيمة «{value}» غير صالحة لسؤال «{column.Question.QuestionText}»");
                    break;

                case ColumnKind.Options:
                    var target = column.Target switch
                    {
                        QuestionTarget.Contact => contactTags,
                        QuestionTarget.Student => studentTags,
                        _ => null
                    };

                    if (target == null)
                        errors.Add($"سؤال «{column.Question.QuestionText}» بدون مستهدف");
                    else
                        CollectTags(column, cell, target, errors);
                    break;
            }
        }

        string? platform = null;
        if (map.PlatformColumnIndex >= 0 && map.PlatformColumnIndex < cells.Count)
        {
            var text = ImportNormalizer.CleanText(cells[map.PlatformColumnIndex]);
            platform = text.Length == 0 ? null : text;
        }

        return new ParsedRow(rowNumber, rawPhone, phone, contactName, studentName, contactTags, studentTags, platform, fields ?? NoFields)
        {
            Errors = errors
        };
    }

    private static void CollectTags(ColumnMapping column, string cell, HashSet<Guid> target, List<string> errors)
    {
        var text = ImportNormalizer.CleanText(cell);

        if (column.OptionTags.TryGetValue(text, out var tags))
        {
            target.UnionWith(tags);
            return;
        }

        if (column.Question.Type != QuestionType.MultipleChoice)
        {
            errors.Add($"الإجابة «{text}» ليست من خيارات سؤال «{column.Question.QuestionText}»");
            return;
        }

        // An option text may itself contain a separator, so a plain Split would break it:
        // take the LONGEST run of adjacent segments that is a known option.
        var segments = Segments(text);
        var unknown = new List<string>();
        var i = 0;

        while (i < segments.Count)
        {
            var next = -1;

            for (var j = segments.Count - 1; j >= i; j--)
            {
                var candidate = ImportNormalizer.CleanText(text[segments[i].Start..segments[j].End]);

                if (candidate.Length > 0 && column.OptionTags.TryGetValue(candidate, out var partTags))
                {
                    target.UnionWith(partTags);
                    next = j + 1;
                    break;
                }
            }

            if (next < 0)
            {
                var part = ImportNormalizer.CleanText(text[segments[i].Start..segments[i].End]);
                if (part.Length > 0)
                    unknown.Add(part);

                next = i + 1;
            }

            i = next;
        }

        if (unknown.Count > 0)
            errors.Add($"الإجابات «{string.Join("، ", unknown)}» ليست من خيارات سؤال «{column.Question.QuestionText}»");
    }

    private static List<(int Start, int End)> Segments(string text)
    {
        var result = new List<(int Start, int End)>();
        var start = 0;

        for (var k = 0; k <= text.Length; k++)
        {
            if (k < text.Length && Array.IndexOf(Separators, text[k]) < 0)
                continue;

            if (k > start)
                result.Add((start, k));

            start = k + 1;
        }

        return result;
    }
}