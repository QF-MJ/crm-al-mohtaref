using CRM.AlMohtaref.Application.Features.Tasks.CreateTask;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Issues;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Application.Features.Issues.CreateIssue;
public sealed class CreateIssueCommandHandler(IIssueRepository issueRepository,ICurrentUserService currentUser,
    ISender sender, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateIssueCommand, Guid>
{
    public async Task<Guid> Handle(CreateIssueCommand request, CancellationToken cancellationToken)
    {
        var issue = Issue.Create(request.Title, request.Description, request.IssueType, currentUser.UserId!.Value);
        issueRepository.Add(issue);

        string taskTitle = $"معالجة مشكلة: {request.Title}";
        string taskDescription = $"""
            تم إنشاء هذه المهمة تلقائياً لمتابعة المشكلة التالية:
            - عنوان المشكلة: {request.Title}
            - التفاصيل: {request.Description}
            """;

        var createTaskCommand = new CreateTaskCommand(
            Title: taskTitle,
            Description: taskDescription,
            Type: TaskType.Issue,
            TaskStatus: TaskStatus.Pending,
            StartTime: request.StartTime,
            EndTime: request.EndTime,
            AssignedToUserId: request.AssignedToUserId,
            ParentTaskId: null,
            CampaignId: null,
            IssueId: issue.Id,
            SubTasks: request.SubTasks,
            true
        );

        Guid taskId = await sender.Send(createTaskCommand, cancellationToken);
        issue.AssignTask(taskId);

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return issue.Id;
    }
}