using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Common.Extensions;
using CRM.AlMohtaref.Application.Common.Interfaces.Services;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Domain.Extensions;
using MediatR;
using TaskEntity = CRM.AlMohtaref.Domain.Entities.Tasks.Task;

namespace CRM.AlMohtaref.Application.Features.Tasks.CreateTask;

public class CreateTaskCommandHandler(ITaskRepository taskRepository, ICampaignRepository campaignRepository, IIssueRepository issueRepository,
    IContactRepository contactRepository, IUserRepository userRepository, ICampaignLeadRepository campaignLeadRepository, ICurrentUserService currentUser,
    IUnitOfWork unitOfWork, IStudentStatusUpdateService studentStatusUpdateService) 
    : IOwnershipChecker<Guid>, IRequestHandler<CreateTaskCommand, Guid>
{
    public async Task<Guid> Handle(CreateTaskCommand command, CancellationToken ct)
    {
        currentUser.EnsureCanManageTaskType(command.Type);

        if (!await userRepository.ExistsAsync(command.AssignedToUserId, ct))
        {
            throw new NotFoundException($"المستخدم بالمعرف \"{command.AssignedToUserId}\" غير موجود");
        }

        if (!await IsOwnerAsync(command.AssignedToUserId, ct))
        {
            throw new ForbiddenException($"لا تملك صلاحيات إسناد مهام للمستخدم بالمعرف \"{command.AssignedToUserId}\"");
        }


        if (command.ParentTaskId.HasValue &&
            !await taskRepository.IsCampaignTaskAsync(command.ParentTaskId.Value, ct))
        {
            throw new BadRequestException("المهمة الأب غير موجودة أو ليست من نوع حملة");
        }

        var task = TaskEntity.Create(
            command.Title,
            command.Description,
            command.Type,
            command.TaskStatus,
            command.StartTime,
            command.EndTime,
            currentUser.UserId!.Value,
            command.AssignedToUserId,
            command.ParentTaskId
        );

        if (command.Type == TaskType.Campaign)
        {
            var campaign = await campaignRepository.GetByIdAsync(command.CampaignId!.Value, ct)
                ?? throw new NotFoundException($"الحملة بالمعرف \"{command.CampaignId}\" غير موجودة");

            if (campaign.TaskId.HasValue)
                throw new BadRequestException("هذه الحملة مرتبطة بمهمة مسبقاً");

            campaign.AssignTask(task.Id);
        }

        if (command.SubTasks is { Count: > 0 })
        {
            var contactStudentsMap = command.SubTasks
                .GroupBy(s => s.ContactId)
                .ToDictionary(
                    g => g.Key,
                    g => g.SelectMany(x => x.StudentIds).Distinct().ToList());

            if (!await contactRepository.ValidateContactsWithStudentsAsync(contactStudentsMap, ct))
            {
                throw new BadRequestException("بعض جهات الاتصال أو الطلاب غير موجودين أو غير مرتبطين ببعضهم");
            }

            var newLeadStatus = command.Type.ToLeadStatus();
            if (newLeadStatus.HasValue && command.ParentTaskId.HasValue)
            {
                if (command.ParentTaskId.HasValue)
                {
                    var studentIds = contactStudentsMap.Values.SelectMany(ids => ids).Distinct().ToList();
                    await studentStatusUpdateService.UpdateStatusByTaskTypeAsync(
                                command.ParentTaskId.Value,
                                studentIds,
                                command.Type,
                                ct);
                }
            }


            foreach (var item in command.SubTasks)
            {
                var subTask = TaskEntity.Create(
                    command.Title,
                    command.Description,
                    TaskType.SubTask,
                    command.TaskStatus,
                    command.StartTime,
                    command.EndTime,
                    currentUser.UserId!.Value,
                    command.AssignedToUserId,
                    task.Id);

                subTask.AddStudents(item.StudentIds);
                taskRepository.Add(subTask);
            }
        }

        taskRepository.Add(task);
        await unitOfWork.SaveChangesAsync(ct);

        return task.Id;
    }

    public async Task<bool> IsOwnerAsync(Guid userId, CancellationToken ct = default)
    {
        if (userId == currentUser.UserId)
            return true;

        if (currentUser.Permissions == null)
            return false;

        return currentUser.IsAdministrationManager()
            || await userRepository.IsManagerOfUserAsync(userId, currentUser.Permissions, ct);
    }
}
