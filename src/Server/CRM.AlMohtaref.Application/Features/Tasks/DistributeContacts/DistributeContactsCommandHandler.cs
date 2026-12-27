using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Tasks.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Tasks.DistributeContacts;

public class DistributeContactsCommandHandler(ITaskRepository taskRepository, IContactRepository contactRepository,
    IUserRepository userRepository, ICampaignLeadRepository campaignLeadRepository,
    ITaskDistributionService distributionService,
    ICurrentUserService currentUser, IUnitOfWork unitOfWork)
    : IRequestHandler<DistributeContactsCommand, DistributeContactsResult>
{
    public async Task<DistributeContactsResult> Handle(DistributeContactsCommand command, CancellationToken ct)
    {
        var parentTask = await taskRepository.GetByCampaignIdAsync(command.CampaignId, ct)
            ?? throw new BadRequestException("المهمة الأب غير موجودة أو ليست من نوع حملة");

        if (!await userRepository.AllExistAsync(command.AssignedToUserIds, ct))
        {
            throw new NotFoundException("بعض الموظفين المحددين للتوزيع غير موجودين");
        }

        int totalCapacity = command.AssignedToUserIds.Count * command.TimeSlots.Count * command.ContactsPerTask;

        var contacts = await contactRepository.GetContactsForDistributionAsync(
            command.CampaignId,
            command.TrackId,
            command.LeadStatus,
            command.TagIds,
            totalCapacity,
            ct
        );

        if (contacts.Count == 0)
        {
            throw new BadRequestException("لا يوجد عملاء مطابقون للفلاتر المحددة");
        }

        var tasks = distributionService.CreateTasks(
            contacts,
            command.AssignedToUserIds,
            command.TimeSlots,
            command.Title,
            command.Description,
            command.Type,
            currentUser.UserId!.Value,
            parentTask.Id
        );

        if (tasks == null || tasks.Count == 0)
        {
            throw new BadRequestException("تعذر إنشاء المهام بناءً على معايير التوزيع المحددة");
        }

        taskRepository.AddRange(tasks);

        var newLeadStatus = MapTaskTypeToLeadStatus(command.Type);
        var studentIds = contacts.SelectMany(c => c.Students).Select(s => s.Id).Distinct().ToList();

        if (newLeadStatus.HasValue && studentIds.Count > 0)
        {
            await campaignLeadRepository.UpdateLeadsStatusAsync(parentTask.Id, studentIds, newLeadStatus.Value, ct);
        }

        await unitOfWork.SaveChangesAsync(ct);

        int subTasksCount = tasks.Count(t => t.TaskType == TaskType.SubTask);

        return new DistributeContactsResult(
            contacts.Count,
            tasks.Count - subTasksCount,
            subTasksCount,
            Math.Max(0, totalCapacity - contacts.Count)
        );
    }

    private static LeadStatus? MapTaskTypeToLeadStatus(TaskType taskType) => taskType switch
    {
        TaskType.Contact => LeadStatus.Contacting,
        TaskType.FollowUp => LeadStatus.FollowingUp,
        TaskType.Confirmation => LeadStatus.Confirming,
        TaskType.Placement => LeadStatus.Assigning,
        _ => null
    };
}