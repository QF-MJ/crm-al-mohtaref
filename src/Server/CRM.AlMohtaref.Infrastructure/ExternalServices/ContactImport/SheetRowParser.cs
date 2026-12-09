using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Infrastructure.ExternalServices.ContactImport;

// One row -> ParsedRow. No reflection here: field columns only carry a ready FieldBinding.
public sealed class SheetRowParser : ISheetRowParser
{
    private static readonly IReadOnlyList<FieldValue> NoFields = Array.Empty<FieldValue>();
    private static readonly char[] Separators = { ',', '،', ';', '؛' };

    public ParsedRow Parse(SheetMap map, IReadOnlyList<string> cells, int rowNumber)
    {
        string? rawPhone = null, phone = null, contactName = null, studentName = null;
        var contactTags = new HashSet<Guid>();
        var studentTags = new HashSet<Guid>();
        List<FieldValue>? fields = null;

        foreach (var column in map.Columns)
        {
            var cell = column.ColumnIndex < cells.Count ? cells[column.ColumnIndex] : null;
            if (string.IsNullOrWhiteSpace(cell))
                continue;

            switch (column.Kind)
            {
                case ColumnKind.Phone:
                    rawPhone = cell.Trim();
                    phone = ImportNormalizer.NormalizePhone(cell);
                    break;

                case ColumnKind.ContactName:
                    contactName = ImportNormalizer.CleanText(cell);
                    break;

                case ColumnKind.StudentName:
                    studentName = ImportNormalizer.CleanText(cell);
                    break;

                case ColumnKind.Field:
                    (fields ??= new List<FieldValue>()).Add(new FieldValue(column.Binding!, ImportNormalizer.CleanText(cell)));
                    break;

                case ColumnKind.Options:
                    CollectTags(column, cell, column.Target == QuestionTarget.Contact ? contactTags : studentTags);
                    break;
            }
        }

        string? platform = null;
        if (map.PlatformColumnIndex >= 0 && map.PlatformColumnIndex < cells.Count)
        {
            var text = ImportNormalizer.CleanText(cells[map.PlatformColumnIndex]);
            platform = text.Length == 0 ? null : text;
        }

        return new ParsedRow(rowNumber, rawPhone, phone, contactName, studentName, contactTags, studentTags, platform, fields ?? NoFields);
    }

    private static void CollectTags(ColumnMapping column, string cell, HashSet<Guid> target)
    {
        var text = ImportNormalizer.CleanText(cell);

        if (column.OptionTags.TryGetValue(text, out var tags))
        {
            target.UnionWith(tags);
            return;
        }

        if (column.Question.Type != QuestionType.MultipleChoice)
            return;

        foreach (var part in text.Split(Separators, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            if (column.OptionTags.TryGetValue(ImportNormalizer.CleanText(part), out var partTags))
                target.UnionWith(partTags);
        }
    }
}