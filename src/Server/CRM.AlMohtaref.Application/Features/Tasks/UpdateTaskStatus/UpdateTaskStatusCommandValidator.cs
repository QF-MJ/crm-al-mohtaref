using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Tasks.UpdateTaskStatus;

public sealed class UpdateTaskStatusCommandValidator : AbstractValidator<UpdateTaskStatusCommand>
{
    public UpdateTaskStatusCommandValidator()
    {
        RuleFor(x => x.TaskId)
            .NotEmpty().WithMessage("معرف المهمة مطلوب");

        RuleFor(x => x.Status)
            .IsInEnum().WithMessage("حالة المهمة غير صالحة");
    }
}