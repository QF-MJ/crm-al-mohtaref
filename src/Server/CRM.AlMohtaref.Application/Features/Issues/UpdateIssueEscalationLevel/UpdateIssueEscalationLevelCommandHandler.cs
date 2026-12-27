using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;
using static CRM.AlMohtaref.Application.Interfaces.Repositories.IIssueRepository;

namespace CRM.AlMohtaref.Application.Features.Issues.UpdateIssueStatus;

public sealed class UpdateIssueEscalationLevelCommandHandler(IIssueRepository issueRepository, ICurrentUserService currentUser, IUnitOfWork unitOfWork)
    : IOwnershipChecker<IssueWithAssignee>, IRequestHandler<UpdateIssueEscalationLevelCommand>
{
    public async Task Handle(UpdateIssueEscalationLevelCommand request, CancellationToken ct)
    {
        var issueWithAssignee = await issueRepository.GetByIdAsync(request.Id, ct);

        if (issueWithAssignee == null)
        {
            throw new NotFoundException($"المشكلة بالمعرف \"{request.Id}\" غير موجودة");
        }

        if (!await IsOwnerAsync(issueWithAssignee, ct))
        {
            throw new ForbiddenException("تعديل مستوى تصعيد هذه المشكلة متاح لمنشئها أو للمسندة إليه أو لمدير قسم خدمة العملاء فقط");
        }

        if (issueWithAssignee.Issue.IssueStatus is IssueStatus.Resolved or IssueStatus.Closed)
        {
            throw new BadRequestException("لا يمكن تعديل مستوى تصعيد المشكلة بعد حلها أو إغلاقها");
        }

        issueWithAssignee.Issue.Escalate(request.EscalationLevel);

        await unitOfWork.SaveChangesAsync(ct);
    }

    public Task<bool> IsOwnerAsync(IssueWithAssignee issueWithAssignee, CancellationToken ct = default)
    {
        if (issueWithAssignee.Issue.CreatedByUserId == currentUser.UserId
            || issueWithAssignee.AssignedUserId == currentUser.UserId)
            return Task.FromResult(true);

        if (currentUser.Permissions == null)
            return Task.FromResult(false);

        return Task.FromResult(currentUser.IsAdministrationManager()
            || currentUser.IsDepartmentManager("خدمة العملاء"));
    }
}
