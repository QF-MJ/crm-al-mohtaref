
using CRM.AlMohtaref.Application.Features.Tasks.UpdateTaskStatus;
using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Tasks.UpdateTaskStatus;

    public class UpdateTaskStatusCommandValidator: AbstractValidator<UpdateTaskStatusCommand>
    {
         public UpdateTaskStatusCommandValidator()
         {
             RuleFor(x => x.Status)
               .IsInEnum().WithMessage("حالة المهمة غير صالحة");

             RuleFor(x => x.TaskId)
               .NotEmpty().WithMessage("معرّف المهمة مطلوب");
         }
    }

