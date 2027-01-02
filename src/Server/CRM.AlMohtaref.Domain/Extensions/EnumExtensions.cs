using System.ComponentModel;
using System.Reflection;

namespace CRM.AlMohtaref.Domain.Extensions;

public static class EnumExtensions
{
    public static string ToArabicName(this Enum value)
    {
        var field = value.GetType().GetField(value.ToString());
        var attribute = field?.GetCustomAttribute<DescriptionAttribute>();
        return attribute?.Description ?? value.ToString();
    }
}

