using CRM.AlMohtaref.Domain.Enums;
using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Issues.CreateIssue;

public sealed class CreateIssueCommandValidator : AbstractValidator<CreateIssueCommand>
{
    public CreateIssueCommandValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty()
            .WithMessage("عنوان المشكلة مطلوب")
            .MaximumLength(200)
            .WithMessage("عنوان المشكلة يجب ألا يتجاوز 200 حرف");

        RuleFor(x => x.Description)
            .MaximumLength(2000)
            .When(x => !string.IsNullOrEmpty(x.Description))
            .WithMessage("وصف المشكلة يجب ألا يتجاوز 2000 حرف");

        RuleFor(x => x.IssueType)
            .IsInEnum()
            .WithMessage("نوع المشكلة غير صالح");

        When(x => RequiresSubTasks(x.IssueType), () =>
        {
            RuleFor(x => x.SubTasks)
                .NotEmpty()
                .WithMessage("يجب تحديد عميل وطالب لهذا النوع من المشاكل");
        });

        When(x => x.IssueType == IssueType.Instructor, () =>
        {
            RuleFor(x => x.SubTasks)
                .Empty()
                .WithMessage("مشكلة المدرّس لا ترتبط بعملاء، يجب ألا تحتوي على مهام فرعية");
        });
    }

    private static bool RequiresSubTasks(IssueType issueType) => issueType is
        IssueType.Course or
        IssueType.Group or
        IssueType.Session or
        IssueType.Subscription or
        IssueType.Payment or
        IssueType.Student;
}
