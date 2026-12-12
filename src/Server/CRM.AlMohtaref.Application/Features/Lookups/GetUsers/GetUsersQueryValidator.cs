using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetUsers;

public sealed class GetUsersQueryValidator : AbstractValidator<GetUsersQuery>
{
    public GetUsersQueryValidator()
    {
        RuleFor(x => x.ManagerId)
            .NotEmpty()
            .WithMessage("معرّف المدير مطلوب.");
    }
}
