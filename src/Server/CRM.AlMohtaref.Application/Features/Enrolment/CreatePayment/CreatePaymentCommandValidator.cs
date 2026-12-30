using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Enrolment.CreatePayment;

public class CreatePaymentCommandValidator : AbstractValidator<CreatePaymentCommand>
{
    public CreatePaymentCommandValidator()
    {
        RuleFor(x => x.CourseId)
            .NotEmpty()
            .WithMessage("الكورس مطلوب");

        RuleFor(x => x.StudentId)
            .NotEmpty()
            .WithMessage("الطالب مطلوب");

        RuleFor(x => x.TotalPayment)
            .GreaterThanOrEqualTo(0)
            .WithMessage("يجب أن يكون المبلغ صفراً أو أكثر")
            .PrecisionScale(18, 2, false)
            .WithMessage("المبلغ يتجاوز الحد المسموح");
    }
}