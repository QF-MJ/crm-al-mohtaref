using CRM.AlMohtaref.Domain.Enums;
using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Tasks.DistributeContacts;

public class DistributeContactsCommandValidator : AbstractValidator<DistributeContactsCommand>
{
    public DistributeContactsCommandValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("عنوان المهمة مطلوب")
            .MaximumLength(200).WithMessage("عنوان المهمة يجب ألا يتجاوز 200 حرف");

        RuleFor(x => x.Description)
            .MaximumLength(2000).WithMessage("وصف المهمة يجب ألا يتجاوز 2000 حرف");

        RuleFor(x => x.Type)
            .IsInEnum().WithMessage("نوع المهمة غير صالح")
            .Must(IsOperationalTask)
            .WithMessage("نوع المهمة يجب أن يكون: تواصل، متابعة، تثبيت، أو تسكين");


        RuleFor(x => x.ContactsPerTask)
            .GreaterThan(0).WithMessage("عدد العملاء في المهمة الواحدة يجب أن يكون أكبر من صفر");

        RuleFor(x => x.AssignedToUserIds)
            .NotEmpty().WithMessage("يجب تحديد موظف واحد على الأقل للتوزيع")
            .Must(ids => ids is null || ids.All(id => id != Guid.Empty))
            .WithMessage("معرف الموظف غير صالح")
            .Must(ids => ids is null || ids.Distinct().Count() == ids.Count)
            .WithMessage("لا يمكن تكرار نفس الموظف في قائمة التوزيع");

        RuleFor(x => x.TimeSlots)
            .NotEmpty().WithMessage("يجب تحديد فترة زمنية واحدة على الأقل");

        RuleForEach(x => x.TimeSlots).ChildRules(slot =>
        {
            slot.RuleFor(s => s.EndTime)
                .Must((s, endTime) => endTime.Date >= s.StartTime.Date)
                .WithMessage("تاريخ الانتهاء يجب أن يكون أكبر من أو يساوي تاريخ البدء");
        });

        RuleFor(x => x.CampaignId)
            .NotEqual(Guid.Empty)
            .WithMessage("معرف الحملة غير صالح");

        RuleFor(x => x.TrackId)
            .NotEqual(Guid.Empty)
            .When(x => x.TrackId.HasValue)
            .WithMessage("معرف المسار غير صالح");

        RuleFor(x => x.LeadStatus)
            .IsInEnum()
            .When(x => x.LeadStatus.HasValue)
            .WithMessage("حالة العميل غير صالحة");

        RuleFor(x => x.TagIds)
            .Must(ids => ids is null || ids.All(id => id != Guid.Empty))
            .WithMessage("معرف الوسم غير صالح")
            .Must(ids => ids is null || ids.Distinct().Count() == ids.Count)
            .WithMessage("لا يمكن تكرار نفس الوسم في الفلاتر");
    }

    private static bool IsOperationalTask(TaskType type) =>
        type is TaskType.Contact
            or TaskType.FollowUp
            or TaskType.Confirmation
            or TaskType.Placement;
}
