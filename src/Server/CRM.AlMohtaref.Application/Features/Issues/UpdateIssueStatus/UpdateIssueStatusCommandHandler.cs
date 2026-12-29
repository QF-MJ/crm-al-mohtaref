using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;
using static CRM.AlMohtaref.Application.Interfaces.Repositories.IIssueRepository;

namespace CRM.AlMohtaref.Application.Features.Issues.UpdateIssueStatus;

public sealed class UpdateIssueStatusCommandHandler(IIssueRepository issueRepository, ICurrentUserService currentUser, IUnitOfWork unitOfWork)
    : IOwnershipChecker<IssueWithAssignee>, IRequestHandler<UpdateIssueStatusCommand>
{
    public async Task Handle(UpdateIssueStatusCommand request, CancellationToken ct)
    {
        var issueWithAssignee = await issueRepository.GetByIdAsync(request.Id, ct);

        if (issueWithAssignee == null)
        {
            throw new NotFoundException($"المشكلة بالمعرف \"{request.Id}\" غير موجودة");
        }

        if (!await IsOwnerAsync(issueWithAssignee, ct))
        {
            throw new ForbiddenException("تعديل حالة هذه المشكلة متاح لمنشئها أو للمسندة إليه أو لمدير قسم خدمة العملاء فقط");
        }

        if (request.Status == IssueStatus.Closed)
        {
            if (issueWithAssignee.Issue.IssueStatus != IssueStatus.Resolved)
                throw new BadRequestException("لا يمكن إغلاق المشكلة قبل حلها");

            if (string.IsNullOrWhiteSpace(issueWithAssignee.Issue.ResolutionNote))
                throw new BadRequestException("يجب إضافة ملاحظة الحل قبل إغلاق المشكلة");
        }

        issueWithAssignee.Issue.ChangeStatus(request.Status);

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
