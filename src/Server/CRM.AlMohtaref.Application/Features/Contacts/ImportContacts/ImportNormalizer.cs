using System.Text;

namespace CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;

// Normalization used to detect duplicates (phones for contacts, names for contacts / students).
public static class ImportNormalizer
{
    public static string? NormalizePhone(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
            return null;

        var s = raw.Trim();
        if (s.StartsWith("p:", StringComparison.OrdinalIgnoreCase))
            s = s[2..];

        var sb = new StringBuilder(s.Length);
        foreach (var ch in s)
        {
            if (ch >= '0' && ch <= '9') sb.Append(ch);
            else if (ch >= '٠' && ch <= '٩') sb.Append((char)('0' + (ch - '٠')));
            else if (ch >= '۰' && ch <= '۹') sb.Append((char)('0' + (ch - '۰')));
            else if (ch == '+' && sb.Length == 0) sb.Append('+');
        }

        var result = sb.ToString();
        if (result.StartsWith("00", StringComparison.Ordinal))
            result = "+" + result[2..];

        var digits = result.Count(char.IsDigit);
        return digits >= 7 && digits <= 15 ? result : null;
    }

    public static string NormalizeName(string? name)
    {
        if (string.IsNullOrWhiteSpace(name))
            return string.Empty;

        var sb = new StringBuilder(name.Length);
        var lastSpace = false;

        foreach (var ch in name.Trim())
        {
            // tatweel + arabic diacritics
            if (ch == 'ـ' || (ch >= 'ً' && ch <= 'ٟ'))
                continue;

            var c = ch switch
            {
                'أ' or 'إ' or 'آ' => 'ا', // alef variants
                'ى' => 'ي',                          // alef maqsura -> yaa
                'ة' => 'ه',                          // taa marbuta -> haa
                _ => char.ToLowerInvariant(ch)
            };

            if (char.IsWhiteSpace(c))
            {
                if (!lastSpace) sb.Append(' ');
                lastSpace = true;
            }
            else
            {
                sb.Append(c);
                lastSpace = false;
            }
        }

        return sb.ToString();
    }

    public static string CleanText(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? string.Empty
            : string.Join(' ', value.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));
    }
}