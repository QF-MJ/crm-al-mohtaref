using CRM.AlMohtaref.Application.Common.Fields;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Common;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Entities.Students;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Infrastructure.Services.ExternalServices.ContactImport;

// Header row + configured questions -> SheetMap. Runs once per sheet.
//
// Every column with a header MUST be one of:
//   Skip                                -> ignored (the ONLY case where a column is ignored)
//   Text + field "Platform"             -> platform column (platform name -> PlatformCampaign id, no reflection)
//   Text + "Student.CampaignLeads.X"    -> written on the created lead (LeadFieldBinder)
//   Text + any other field path         -> IFieldBinder (a new field in the DB needs no code change)
//   Choice / MultipleChoice / Boolean   -> option tags, added to the question target (Contact or Student)
// Anything else (no question, unknown field, no target, no options, duplicated header...) stops THIS sheet
// with every reason listed (ContactsImportService.Prepare turns the exception into the sheet error).
//
// The target of a Text question is not used: the field path decides the entity.
public sealed class SheetMappingService(IFieldBinder binder) : ISheetMappingService
{
    public SheetMap Build(IReadOnlyList<string> headers, IReadOnlyList<QuestionMappingDto> mappings)
    {
        var errors = new List<string>();

        var questions = new Dictionary<string, QuestionMappingDto>();
        foreach (var question in mappings)
        {
            var key = Key(question.QuestionText);
            if (key.Length == 0)
                continue;

            if (questions.TryGetValue(key, out var other))
                errors.Add($"السؤالان «{other.QuestionText}» و«{question.QuestionText}» يطابقان نفس عنوان العمود");
            else
                questions.Add(key, question);
        }

        var columns = new List<ColumnMapping>(mappings.Count);
        var used = new Dictionary<string, int>();
        var platformColumn = -1;

        for (var i = 0; i < headers.Count; i++)
        {
            var key = Key(headers[i]);
            if (key.Length == 0)
                continue; // a column without a header is not part of the form

            var name = $"العمود {ColumnLetter(i)} «{ImportNormalizer.CleanText(headers[i])}»";

            if (!questions.TryGetValue(key, out var question))
            {
                errors.Add($"{name}: لا يوجد سؤال مهيأ لهذا العمود، اربطه بسؤال أو اجعل نوع سؤاله «تخطي»");
                continue;
            }

            if (question.Type == QuestionType.Skip)
                continue;

            if (used.TryGetValue(key, out var first))
            {
                errors.Add($"{name}: العنوان مكرر مع العمود {ColumnLetter(first)}");
                continue;
            }

            used.Add(key, i);

            if (string.Equals(question.FieldName?.Trim(), SpecialFields.Platform, StringComparison.OrdinalIgnoreCase))
            {
                if (platformColumn >= 0)
                    errors.Add($"{name}: يوجد أكثر من عمود مرتبط بحقل المنصة (العمود {ColumnLetter(platformColumn)})");
                else
                    platformColumn = i;

                continue;
            }

            var mapped = CreateColumn(i, question, out var error);
            if (mapped == null)
                errors.Add($"{name}: {error}");
            else
                columns.Add(mapped);
        }

        if (errors.Count > 0)
        {
            throw new InvalidOperationException(
                "لم يتم استيراد الورقة لأن إعداد أعمدتها غير مكتمل:" + Environment.NewLine
                + "- " + string.Join(Environment.NewLine + "- ", errors));
        }

        return new SheetMap(columns, platformColumn);
    }

    private ColumnMapping? CreateColumn(int column, QuestionMappingDto question, out string? error)
    {
        error = null;

        if (question.Type == QuestionType.Text)
        {
            if (string.IsNullOrWhiteSpace(question.FieldName))
            {
                error = "سؤال نصي غير مرتبط بأي حقل";
                return null;
            }

            var binding = Bind(question.FieldName.Trim(), out error);
            return binding == null
                ? null
                : new ColumnMapping(column, question, KindOf(binding), binding);
        }

        // Choice / MultipleChoice / Boolean: the tags belong to the question target, nothing else
        if (question.Target is not (QuestionTarget.Contact or QuestionTarget.Student))
        {
            error = "سؤال خيارات بدون مستهدف (طالب أو جهة اتصال)، لا يمكن معرفة لمن تضاف الوسوم";
            return null;
        }

        if (question.Options.Count == 0)
        {
            error = "سؤال خيارات بدون أي خيار مهيأ";
            return null;
        }

        return new ColumnMapping(column, question, ColumnKind.Options, null);
    }

    private FieldBinding? Bind(string path, out string? error)
    {
        error = null;

        try
        {
            var binding = LeadFieldBinder.TryGetProperty(path, out var property)
                ? LeadFieldBinder.Create(path, property)
                : binder.Resolve(path);

            if (binding == null)
            {
                error = $"تعذر ربط الحقل «{path}»";
                return null;
            }

            if (!IsImported(binding.EntityType))
            {
                error = $"الحقل «{path}» يشير إلى {binding.EntityType.Name} وهذا الكيان لا يُكتب أثناء الاستيراد";
                return null;
            }

            return binding;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            error = $"تعذر ربط الحقل «{path}»: {ex.Message}";
            return null;
        }
    }

    private static bool IsImported(Type entityType)
    {
        return typeof(Contact).IsAssignableFrom(entityType)
            || typeof(Student).IsAssignableFrom(entityType)
            || entityType == typeof(CampaignLead);
    }

    private static ColumnKind KindOf(FieldBinding binding)
    {
        if (binding.EntityType == typeof(Contact))
        {
            if (binding.PropertyName == nameof(Contact.PhoneNumber))
                return ColumnKind.Phone;

            if (binding.PropertyName == nameof(Person.FullName))
                return ColumnKind.ContactName;
        }

        if (binding.EntityType == typeof(Student) && binding.PropertyName == nameof(Person.FullName))
            return ColumnKind.StudentName;

        return ColumnKind.Field;
    }

    // 0 -> A, 25 -> Z, 26 -> AA
    private static string ColumnLetter(int index)
    {
        var s = string.Empty;
        for (var n = index + 1; n > 0; n = (n - 1) / 26)
            s = (char)('A' + (n - 1) % 26) + s;
        return s;
    }

    // "<question>?" , "<question>" and "<question_with_underscores>" are the same header
    private static string Key(string? text)
    {
        var s = ImportNormalizer.NormalizeName(text)
            .Replace('_', ' ')
            .Replace("?", string.Empty)
            .Replace("\u061F", string.Empty) // Arabic question mark
            .Replace(":", string.Empty);

        return ImportNormalizer.CleanText(s);
    }
}