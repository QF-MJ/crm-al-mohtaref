using System.ComponentModel;

namespace CRM.AlMohtaref.Domain.Enums;

public enum Role
{
    [Description("مدير")]
    Manager = 1,

    [Description("موظف")]
    Employee = 2
}

