using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetUsers;

public sealed class GetUsersQueryValidator : AbstractValidator<GetUsersQuery>
{
    public GetUsersQueryValidator()
    {
        RuleFor(x => x.ManagerId)
            .NotEmpty()
            .WithMessage("معرّف المدير مطلوب.");

        RuleFor(x => x.DepartmentId)
            .NotEmpty()
            .When(x => x.DepartmentId.HasValue)
            .WithMessage("معرف القسم غير صالح");
    }
}
