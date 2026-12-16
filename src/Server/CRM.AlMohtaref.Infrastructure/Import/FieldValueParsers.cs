using System.Globalization;
using CRM.AlMohtaref.Application.Common.Fields;

namespace CRM.AlMohtaref.Infrastructure.Import;

// Text from a cell -> CLR type of the property. Chosen once per binding.
internal static class FieldValueParsers
{
    private static readonly string[] TrueValues = { "true", "yes", "1", "نعم" };
    private static readonly string[] FalseValues = { "false", "no", "0", "لا" };

    public static bool IsSupported(Type type)
    {
        var t = Nullable.GetUnderlyingType(type) ?? type;
        return t == typeof(string) || t.IsPrimitive || t.IsEnum
               || t == typeof(decimal) || t == typeof(Guid)
               || t == typeof(DateTime) || t == typeof(DateOnly);
    }

    public static FieldValueParser For(Type type)
    {
        var t = Nullable.GetUnderlyingType(type) ?? type;

        if (t == typeof(string)) return ParseString;
        if (t == typeof(Guid)) return ParseGuid;
        if (t == typeof(bool)) return ParseBool;
        if (t == typeof(DateTime)) return ParseDateTime;
        if (t == typeof(DateOnly)) return ParseDateOnly;
        if (t.IsEnum) return (string raw, out object? value) => ParseEnum(t, raw, out value);

        return (string raw, out object? value) => ParseConvertible(t, raw, out value);
    }

    private static bool ParseString(string raw, out object? value)
    {
        value = raw;
        return true;
    }

    private static bool ParseGuid(string raw, out object? value)
    {
        var ok = Guid.TryParse(raw, out var g);
        value = g;
        return ok;
    }

    private static bool ParseBool(string raw, out object? value)
    {
        value = null;
        if (TrueValues.Contains(raw, StringComparer.OrdinalIgnoreCase)) { value = true; return true; }
        if (FalseValues.Contains(raw, StringComparer.OrdinalIgnoreCase)) { value = false; return true; }
        return false;
    }

    private static bool ParseDateTime(string raw, out object? value)
    {
        var ok = DateTime.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal, out var d);
        value = d;
        return ok;
    }

    private static bool ParseDateOnly(string raw, out object? value)
    {
        var ok = DateOnly.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.None, out var d);
        value = d;
        return ok;
    }

    private static bool ParseEnum(Type enumType, string raw, out object? value)
    {
        value = null;
        if (!Enum.TryParse(enumType, raw, true, out var parsed) || !Enum.IsDefined(enumType, parsed!))
            return false;

        value = parsed;
        return true;
    }

    private static bool ParseConvertible(Type type, string raw, out object? value)
    {
        try
        {
            value = Convert.ChangeType(raw, type, CultureInfo.InvariantCulture);
            return true;
        }
        catch (Exception ex) when (ex is FormatException or OverflowException or InvalidCastException)
        {
            value = null;
            return false;
        }
    }
}