using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Courses.GetDeateldCourse;

public class GetDeatildCourseQueryValidator : AbstractValidator<GetDeatildCourseQuery>
{
    public GetDeatildCourseQueryValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty()
            .WithMessage("معرف الكورس مطلوب");
    }
}