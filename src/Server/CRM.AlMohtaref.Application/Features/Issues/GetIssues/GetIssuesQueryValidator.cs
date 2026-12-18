using CRM.AlMohtaref.Application.Common.Queries;
using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Issues.GetIssues;

public sealed class GetIssuesQueryValidator : AbstractValidator<GetIssuesQuery>
{
    public GetIssuesQueryValidator()
    {
        Include(new PagedQueryValidator());

        RuleFor(x => x.Title)
            .Must(title => !string.IsNullOrWhiteSpace(title))
            .When(x => x.Title is not null)
            .WithMessage("عنوان المشكلة لا يمكن أن يكون فارغاً");

        RuleFor(x => x.IssueStatus)
            .IsInEnum()
            .WithMessage("حالة المشكلة غير صالحة")
            .When(x => x.IssueStatus.HasValue);

        RuleFor(x => x.EndTime)
            .Must((x, end) => end!.Value.Date >= x.StartTime!.Value.Date)
            .When(x => x.StartTime.HasValue && x.EndTime.HasValue)
            .WithMessage("تاريخ النهاية يجب أن يكون أكبر من أو يساوي تاريخ البداية");

        RuleFor(x => x.AssignedToUserId)
            .NotEqual(Guid.Empty)
            .WithMessage("معرف المنفذ غير صالح")
            .When(x => x.AssignedToUserId.HasValue);

        RuleFor(x => x.CreatedByUserId)
            .NotEqual(Guid.Empty)
            .WithMessage("معرف المنشئ غير صالح")
            .When(x => x.CreatedByUserId.HasValue);
    }
}
