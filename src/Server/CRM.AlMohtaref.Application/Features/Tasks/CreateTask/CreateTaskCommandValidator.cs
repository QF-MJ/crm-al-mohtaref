using CRM.AlMohtaref.Domain.Enums;
using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Tasks.CreateTask;

public class CreateTaskCommandValidator : AbstractValidator<CreateTaskCommand>
{
    public CreateTaskCommandValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("عنوان المهمة مطلوب")
            .MaximumLength(200).WithMessage("عنوان المهمة يجب ألا يتجاوز 200 حرف");

        RuleFor(x => x.Description)
            .MaximumLength(2000).WithMessage("وصف المهمة يجب ألا يتجاوز 2000 حرف");

        RuleFor(x => x.Type)
            .IsInEnum().WithMessage("نوع المهمة غير صالح")
            .NotEqual(TaskType.SubTask)
            .WithMessage("لا يمكن إنشاء مهمة فرعية بشكل مباشر");

        RuleFor(x => x.TaskStatus)
            .IsInEnum().WithMessage("حالة المهمة غير صالحة");

        RuleFor(x => x.AssignedToUserId)
            .NotEmpty().WithMessage("معرف المنفذ مطلوب");

        // Guid.Empty is never a valid id, whatever the task type is
        RuleFor(x => x.ParentTaskId)
            .NotEqual(Guid.Empty)
            .When(x => x.ParentTaskId.HasValue)
            .WithMessage("معرف المهمة الأب غير صالح");

        RuleFor(x => x.CampaignId)
            .NotEqual(Guid.Empty)
            .When(x => x.CampaignId.HasValue)
            .WithMessage("معرف الحملة غير صالح");

        RuleFor(x => x.IssueId)
            .NotEqual(Guid.Empty)
            .When(x => x.IssueId.HasValue)
            .WithMessage("معرف المشكلة غير صالح");

        // The DB columns are "date": compare the date part only
        RuleFor(x => x.EndTime)
            .Must((x, endTime) => endTime.Date >= x.StartTime.Date)
            .WithMessage("تاريخ الانتهاء يجب أن يكون أكبر من أو يساوي تاريخ البدء");

        When(x => x.Type == TaskType.Normal, () =>
        {
            RuleFor(x => x.ParentTaskId)
                .Null().WithMessage("المهمة العادية لا يجب أن تحتوي على مهمة أب");

            RuleFor(x => x.CampaignId)
                .Null().WithMessage("المهمة العادية لا ترتبط بحملة");

            RuleFor(x => x.IssueId)
                .Null().WithMessage("المهمة العادية لا ترتبط بمشكلة");
        });

        When(x => x.Type == TaskType.Campaign, () =>
        {
            RuleFor(x => x.CampaignId)
                .NotEmpty().WithMessage("يجب تحديد الحملة لمهمة من نوع حملة");

            RuleFor(x => x.ParentTaskId)
                .Null().WithMessage("مهمة الحملة لا يجب أن تحتوي على مهمة أب");

            RuleFor(x => x.IssueId)
                .Null().WithMessage("مهمة الحملة لا ترتبط بمشكلة");
        });

        When(x => x.Type == TaskType.Issue, () =>
        {
            RuleFor(x => x.IsInternal)
                .Equal(true)
                .WithMessage("لا يمكن إنشاء مهمة من نوع مشكلة بشكل مباشر؛ يتم إنشاؤها تلقائياً عند تسجيل مشكلة جديدة.");

            RuleFor(x => x.IssueId)
                .NotEmpty().WithMessage("يجب تحديد المشكلة لمهمة من نوع مشكلة");

            RuleFor(x => x.ParentTaskId)
                .Null().WithMessage("مهمة المشكلة لا يجب أن تحتوي على مهمة أب");

            RuleFor(x => x.CampaignId)
                .Null().WithMessage("مهمة المشكلة لا ترتبط بحملة");
        });


        When(x => IsOperationalTask(x.Type), () =>
        {
            RuleFor(x => x.ParentTaskId)
                .NotEmpty().WithMessage("يجب تحديد مهمة الحملة الرئيسية لهذا النوع من المهام");

            RuleFor(x => x.CampaignId)
                .Null().WithMessage("لا يمكن ربط هذا النوع من المهام بحملة مباشرة، بل يجب ربطه بمهمة الحملة");

            RuleFor(x => x.IssueId)
                .Null().WithMessage("هذا النوع من المهام لا يرتبط بمشكلة");
        });

        When(x => x.SubTasks is { Count: > 0 }, () =>
        {
            RuleFor(x => x.Type)
                .Must(CanHaveSubTasks)
                .WithMessage("المهام الفرعية مسموحة فقط لمهام: مشكلة، تواصل، متابعة، تثبيت، أو تسكين");

            RuleForEach(x => x.SubTasks).ChildRules(subTask =>
            {
                subTask.RuleFor(s => s.ContactId)
                    .NotEmpty().WithMessage("يجب تحديد جهة الاتصال لكل مهمة فرعية");

                subTask.RuleFor(s => s.StudentIds)
                    .NotEmpty().WithMessage("يجب تحديد طالب واحد على الأقل لكل جهة اتصال");

                subTask.RuleFor(s => s.StudentIds)
                    .Must(ids => ids is null || ids.All(id => id != Guid.Empty))
                    .WithMessage("معرف الطالب غير صالح");
            });

            When(x => x.Type == TaskType.Issue, () =>
            {
                RuleForEach(x => x.SubTasks).ChildRules(subTask =>
                {
                    // null is already reported by the NotEmpty rule above
                    subTask.RuleFor(s => s.StudentIds)
                        .Must(ids => ids is null || ids.Count == 1)
                        .WithMessage("في مهمة المشكلة، يجب تحديد طالب واحد فقط لكل جهة اتصال");
                });
            });
        });
    }

    private static bool IsOperationalTask(TaskType type) =>
        type is TaskType.Contact
            or TaskType.FollowUp
            or TaskType.Confirmation
            or TaskType.Placement;

    private static bool CanHaveSubTasks(TaskType type) =>
        type is TaskType.Issue
            or TaskType.Contact
            or TaskType.FollowUp
            or TaskType.Confirmation
            or TaskType.Placement;
}