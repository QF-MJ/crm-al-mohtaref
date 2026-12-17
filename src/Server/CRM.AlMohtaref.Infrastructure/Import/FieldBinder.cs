using System.Collections.Concurrent;
using System.Linq.Expressions;
using System.Reflection;
using CRM.AlMohtaref.Application.Common.Fields;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Entities.Students;

namespace CRM.AlMohtaref.Infrastructure.Import;

// Path "Contact.FullName" -> compiled delegates. Reflection and expression compiling happen
// once per path for the whole life of the app (Singleton); every row afterwards is a plain delegate call.
//
// Adding a new field = adding a Field row with its path in the DB. No code change,
// as long as the root entity is listed in Roots and the property is a simple type.
public sealed class FieldBinder : IFieldBinder
{
    // whitelist: a path can never reach any other entity
    private static readonly Dictionary<string, Type> Roots = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Contact"] = typeof(Contact),
        ["Student"] = typeof(Student)
    };

    private const BindingFlags Flags = BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic;

    private readonly ConcurrentDictionary<string, FieldBinding> _cache = new(StringComparer.OrdinalIgnoreCase);

    public FieldBinding Resolve(string fieldPath)
    {
        if (string.IsNullOrWhiteSpace(fieldPath))
            throw new ArgumentException("مسار الحقل فارغ", nameof(fieldPath));

        return _cache.GetOrAdd(fieldPath.Trim(), Build);
    }

    private static FieldBinding Build(string path)
    {
        var parts = path.Split('.', StringSplitOptions.TrimEntries);

        if (parts.Length != 2 || !Roots.TryGetValue(parts[0], out var entityType))
            throw new InvalidOperationException($"مسار الحقل غير صالح: '{path}' (الشكل المتوقع: Contact.FullName أو Student.FullName)");

        var property = entityType.GetProperty(parts[1], Flags | BindingFlags.IgnoreCase);

        // a property declared on a base class (Person.FullName) must be read from its declaring type
        property = property?.DeclaringType?.GetProperty(property.Name, Flags) ?? property;

        if (property is null)
            throw new InvalidOperationException($"الخاصية '{parts[1]}' غير موجودة في {entityType.Name} (المسار: '{path}')");

        var getter = property.GetGetMethod(true);
        var setter = property.GetSetMethod(true);

        if (getter is null || setter is null)
            throw new InvalidOperationException($"الخاصية '{path}' لا تملك get/set");

        if (!FieldValueParsers.IsSupported(property.PropertyType))
            throw new InvalidOperationException($"نوع الخاصية '{path}' ({property.PropertyType.Name}) غير مدعوم");

        var entity = Expression.Parameter(typeof(object), "entity");
        var value = Expression.Parameter(typeof(object), "value");
        var typed = Expression.Convert(entity, entityType);

        var get = Expression.Lambda<Func<object, object?>>(
                Expression.Convert(Expression.Call(typed, getter), typeof(object)), entity)
            .Compile();

        var set = Expression.Lambda<Action<object, object?>>(
                Expression.Call(typed, setter, Expression.Convert(value, property.PropertyType)), entity, value)
            .Compile();

        return new FieldBinding(path, entityType, property.Name, get, set, FieldValueParsers.For(property.PropertyType));
    }
}
