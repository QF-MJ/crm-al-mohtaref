using System.ComponentModel;

namespace CRM.AlMohtaref.Domain.Enums;

public enum NoteSource
{
    [Description("ملاحظة موظف")]
    User = 1,

    [Description("على لسان العميل")]
    Contact = 2
}
