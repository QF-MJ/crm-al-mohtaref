using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;
using static CRM.AlMohtaref.Application.Interfaces.Repositories.IIssueRepository;

namespace CRM.AlMohtaref.Application.Features.Issues.UpdateIssueResolutionNote;

public sealed class UpdateIssueResolutionNoteCommandHandler(IIssueRepository issueRepository, ICurrentUserService currentUser, 
    IUnitOfWork unitOfWork)
    : IOwnershipChecker<IssueWithAssignee>, IRequestHandler<UpdateIssueResolutionNoteCommand>
{
    public async Task Handle(UpdateIssueResolutionNoteCommand request, CancellationToken ct)
    {
        var issueWithAssignee = await issueRepository.GetByIdAsync(request.Id, ct);

        if (issueWithAssignee == null)
        {
            throw new NotFoundException($"المشكلة بالمعرف \"{request.Id}\" غير موجودة");
        }

        if (issueWithAssignee.Issue.IssueStatus != IssueStatus.Resolved)
        {
            throw new BadRequestException("لا يمكن إضافة أو تعديل ملاحظة الحل إلا بعد حل المشكلة");
        }

        if (!await IsOwnerAsync(issueWithAssignee, ct))
        {
            throw new ForbiddenException("لا يمكنك تعديل ملاحظة الحل إلا إذا كنت منشئ المشكلة، أو الموظف المسندة إليه، أو مدير قسم خدمة العملاء");
        }

        issueWithAssignee.Issue.UpdateResolutionNote(request.ResolutionNote);

        await unitOfWork.SaveChangesAsync(ct);
    }

    public Task<bool> IsOwnerAsync(IssueWithAssignee issueWithAssignee, CancellationToken ct = default)
    {
        if (issueWithAssignee.Issue.CreatedByUserId == currentUser.UserId)
            return Task.FromResult(true);

        if (currentUser.Permissions == null)
            return Task.FromResult(false);

        return Task.FromResult(currentUser.IsAdministrationManager()
            || currentUser.IsDepartmentManager("خدمة العملاء"));
    }
}
