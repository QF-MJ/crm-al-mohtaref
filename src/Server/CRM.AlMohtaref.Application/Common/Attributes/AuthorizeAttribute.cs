using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Common.Attributes;

[AttributeUsage(AttributeTargets.Class, AllowMultiple = true, Inherited = true)]
public sealed class AuthorizePermissionsAttribute : Attribute
{
    public Role Role { get; init; }

    public string Department { get; init; }
}