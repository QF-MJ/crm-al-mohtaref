using System.Collections.Concurrent;
using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Reflection;
using System.Runtime.CompilerServices;
using CRM.AlMohtaref.Application.Common.Fields;
using CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;
using CRM.AlMohtaref.Domain.Entities.Campaigns;

namespace CRM.AlMohtaref.Infrastructure.Services.ExternalServices.ContactImport;

internal static class LeadFieldBinder
{
    private static readonly HashSet<string> Reserved = new(StringComparer.OrdinalIgnoreCase)
    {
        nameof(CampaignLead.Id),
        nameof(CampaignLead.CampaignId),
        nameof(CampaignLead.PlatformCampaignId),
        nameof(CampaignLead.StudentId)
    };

    private static readonly ConcurrentDictionary<Type, Dictionary<string, object>> EnumTexts = new();

    private delegate bool TryParser<T>(string s, out T result);

    public static bool TryGetProperty(string path, out string property)
    {
        property = string.Empty;

        var parts = path.Split('.', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        var at = Array.FindIndex(parts, p =>
            p.Equals("CampaignLeads", StringComparison.OrdinalIgnoreCase)
            || p.Equals(nameof(CampaignLead), StringComparison.OrdinalIgnoreCase));

        if (at < 0 || at > 1)
            return false;

        if (at == 1 && !parts[0].Equals("Student", StringComparison.OrdinalIgnoreCase))
            return false;

        property = string.Join('.', parts.Skip(at + 1));
        return true;
    }

    public static FieldBinding Create(string path, string propertyName)
    {
        if (propertyName.Length == 0 || propertyName.Contains('.'))
            throw new InvalidOperationException($"مسار الحقل «{path}» غير مدعوم: يجب أن يشير إلى خاصية مباشرة في سجل الطفل بالحملة");

        var property = typeof(CampaignLead).GetProperty(propertyName,
            BindingFlags.Public | BindingFlags.Instance | BindingFlags.IgnoreCase);

        if (property == null)
            throw new InvalidOperationException($"الخاصية «{propertyName}» غير موجودة في سجل الطفل بالحملة (الحقل «{path}»)");

        if (Reserved.Contains(property.Name))
            throw new InvalidOperationException($"الخاصية «{property.Name}» تُحدد تلقائياً أثناء الاستيراد ولا تُقرأ من الورقة");

        var getter = property.GetGetMethod(nonPublic: true);
        var setter = property.GetSetMethod(nonPublic: true);
        if (getter == null || setter == null)
            throw new InvalidOperationException($"الخاصية «{property.Name}» في سجل الطفل بالحملة غير قابلة للكتابة");

        var parse = CreateParser(property.PropertyType)
            ?? throw new InvalidOperationException($"نوع الخاصية «{property.Name}» ({property.PropertyType.Name}) غير مدعوم في الاستيراد");

        return new FieldBinding(
            path,
            typeof(CampaignLead),
            property.Name,
            entity => getter.Invoke(entity, null),
            (entity, value) => setter.Invoke(entity, new[] { value }),
            parse);
    }

    private static FieldValueParser? CreateParser(Type type)
    {
        var t = Nullable.GetUnderlyingType(type) ?? type;

        if (t == typeof(string))
            return (string raw, out object? value) => { value = raw; return true; };

        if (t.IsEnum)
        {
            var texts = EnumTexts.GetOrAdd(t, BuildEnumTexts);
            return (string raw, out object? value) => texts.TryGetValue(ImportNormalizer.NormalizeName(raw), out value);
        }

        if (t == typeof(int))
            return From((string s, out int r) => int.TryParse(s, NumberStyles.Integer, CultureInfo.InvariantCulture, out r));

        if (t == typeof(long))
            return From((string s, out long r) => long.TryParse(s, NumberStyles.Integer, CultureInfo.InvariantCulture, out r));

        if (t == typeof(decimal))
            return From((string s, out decimal r) => decimal.TryParse(s, NumberStyles.Number, CultureInfo.InvariantCulture, out r));

        if (t == typeof(double))
            return From((string s, out double r) => double.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out r));

        if (t == typeof(DateTime))
            return From((string s, out DateTime r) => DateTime.TryParse(s, CultureInfo.InvariantCulture, DateTimeStyles.AssumeLocal, out r));

        if (t == typeof(Guid))
            return From((string s, out Guid r) => Guid.TryParse(s, out r));

        if (t == typeof(bool))
        {
            return From((string s, out bool r) =>
            {
                var k = ImportNormalizer.NormalizeName(s);
                r = k is "نعم" or "1" or "true" or "yes";
                return r || k is "لا" or "0" or "false" or "no";
            });
        }

        return null;
    }

    private static FieldValueParser From<T>(TryParser<T> parse)
    {
        return (string raw, out object? value) =>
        {
            if (parse(raw, out var result))
            {
                value = result;
                return true;
            }

            value = null;
            return false;
        };
    }

    private static Dictionary<string, object> BuildEnumTexts(Type enumType)
    {
        var texts = new Dictionary<string, object>();

        void Add(string? text, object value)
        {
            var key = ImportNormalizer.NormalizeName(text);
            if (key.Length > 0)
                texts.TryAdd(key, value);
        }

        var displayMethods = DisplayMethods(enumType).ToList();

        foreach (var value in Enum.GetValues(enumType))
        {
            var name = Enum.GetName(enumType, value)!;
            var member = enumType.GetField(name)!;

            Add(name, value);
            Add(Convert.ToInt64(value, CultureInfo.InvariantCulture).ToString(CultureInfo.InvariantCulture), value);
            Add(member.GetCustomAttribute<DescriptionAttribute>()?.Description, value);
            Add(member.GetCustomAttribute<DisplayAttribute>()?.Name, value);

            foreach (var method in displayMethods)
            {
                try
                {
                    Add(method.Invoke(null, new[] { value }) as string, value);
                }
                catch
                {
                }
            }
        }

        return texts;
    }

    private static IEnumerable<MethodInfo> DisplayMethods(Type enumType)
    {
        Type?[] types;
        try
        {
            types = enumType.Assembly.GetTypes();
        }
        catch (ReflectionTypeLoadException ex)
        {
            types = ex.Types;
        }

        return types
            .Where(t => t is { IsAbstract: true, IsSealed: true })
            .SelectMany(t => t!.GetMethods(BindingFlags.Public | BindingFlags.Static))
            .Where(m => m.ReturnType == typeof(string)
                && !m.IsGenericMethodDefinition
                && m.IsDefined(typeof(ExtensionAttribute), false)
                && m.GetParameters() is { Length: 1 } p
                && p[0].ParameterType == enumType);
    }
}
