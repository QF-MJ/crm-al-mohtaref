using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetActiveTasks;

public sealed class GetActiveTasksQueryValidator : AbstractValidator<GetActiveTasksQuery>
{
    public GetActiveTasksQueryValidator()
    {
        RuleFor(x => x.Type)
            .IsInEnum()
            .WithMessage("نوع المهمة غير صالح");
    }
}
