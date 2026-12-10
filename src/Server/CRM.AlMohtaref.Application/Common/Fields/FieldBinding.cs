namespace CRM.AlMohtaref.Application.Common.Fields;

public enum FieldWriteMode
{
    // write only when the current value is empty (never destroys existing data)
    OnlyIfEmpty = 0,
    Overwrite = 1
}

public delegate bool FieldValueParser(string raw, out object? value);

// One resolved field: compiled getter / setter / parser. No reflection at row time.
public sealed class FieldBinding
{
    private readonly Func<object, object?> _get;
    private readonly Action<object, object?> _set;
    private readonly FieldValueParser _parse;

    public FieldBinding(
        string path,
        Type entityType,
        string propertyName,
        Func<object, object?> get,
        Action<object, object?> set,
        FieldValueParser parse)
    {
        Path = path;
        EntityType = entityType;
        PropertyName = propertyName;
        _get = get;
        _set = set;
        _parse = parse;
    }

    public string Path { get; }

    // Contact or Student: tells the caller which object to pass to Apply
    public Type EntityType { get; }

    // Validates a raw value WITHOUT writing it: the import uses it at parse time to reject the row with a reason.
    public bool TryParse(string? raw, out object? value)
    {
        value = null;
        return !string.IsNullOrWhiteSpace(raw) && _parse(raw.Trim(), out value);
    }
    public string PropertyName { get; }

    public bool AppliesTo(object entity)
    {
        return EntityType.IsInstanceOfType(entity);
    }

    // true = value written
    public bool Apply(object entity, string? raw, FieldWriteMode mode = FieldWriteMode.OnlyIfEmpty)
    {
        if (string.IsNullOrWhiteSpace(raw))
            return false;

        if (!AppliesTo(entity))
            throw new ArgumentException($"الحقل '{Path}' لا ينتمي إلى النوع '{entity.GetType().Name}'", nameof(entity));

        if (mode == FieldWriteMode.OnlyIfEmpty && !IsEmpty(_get(entity)))
            return false;

        if (!_parse(raw.Trim(), out var value))
            return false;

        _set(entity, value);
        return true;
    }

    private static bool IsEmpty(object? current)
    {
        return current switch
        {
            null => true,
            string s => string.IsNullOrWhiteSpace(s),
            Guid g => g == Guid.Empty,
            _ => false
        };
    }
}