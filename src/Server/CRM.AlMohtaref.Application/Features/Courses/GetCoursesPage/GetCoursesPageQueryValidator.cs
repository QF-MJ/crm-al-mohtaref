using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Courses.GetCoursesPage;

public class GetCoursesPageQueryValidator : AbstractValidator<GetCoursesPageQuery>
{
    public GetCoursesPageQueryValidator()
    {
        RuleFor(x => x.PageNumber)
            .GreaterThan(0)
            .WithMessage("رقم الصفحة يجب أن يكون أكبر من صفر");

        RuleFor(x => x.Name)
            .MaximumLength(200)
            .When(x => !string.IsNullOrWhiteSpace(x.Name))
            .WithMessage("اسم الكورس يجب ألا يتجاوز 200 حرف");

        RuleFor(x => x.Days)
            .GreaterThan(0).LessThan(128)
            .When(x => x.Days.HasValue)
            .WithMessage("الأيام غير صحيحة");
    }
}