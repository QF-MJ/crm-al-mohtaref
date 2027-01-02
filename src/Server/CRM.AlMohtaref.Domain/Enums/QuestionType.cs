using System.ComponentModel;

namespace CRM.AlMohtaref.Domain.Enums;

public enum QuestionType
{
    [Description("نص")]
    Text = 1,

    [Description("اختيار واحد")]
    Choice = 2,

    [Description("اختيار متعدد")]
    MultipleChoice = 3,

    [Description("نعم / لا")]
    Boolean = 4,

    [Description("تخطي")]
    Skip = 5
}
