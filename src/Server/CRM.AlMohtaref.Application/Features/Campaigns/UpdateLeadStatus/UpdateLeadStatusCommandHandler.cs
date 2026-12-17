using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.UpdateLeadStatus;

public class UpdateLeadStatusCommandHandler(ICampaignLeadRepository campaignLeadRepository, ITaskRepository taskRepository,
    ICurrentUserService currentUser)
    : IOwnershipChecker<Guid>, IRequestHandler<UpdateLeadStatusCommand> 
{
    public async Task Handle(UpdateLeadStatusCommand request, CancellationToken cancellationToken)
    {
        if (!await IsOwnerAsync(request.Id, cancellationToken))
        {
            throw new ForbiddenException($"ليس لديك صلاحية لتعديل حالة العميل المحتمل ذو المعرف '{request.Id}'");
        }

        if (!await campaignLeadRepository.ExistsAsync(request.Id, cancellationToken))
        {
            throw new NotFoundException($"العميل المحتمل ذو المعرف '{request.Id}' غير موجود");
        }

        await campaignLeadRepository.UpdateStatusAsync(request.Id, request.Status, cancellationToken);
    }

    public async Task<bool> IsOwnerAsync(Guid leadId, CancellationToken ct = default)
    {
        return currentUser.IsAdministrationManager()
            || currentUser.IsDepartmentManager("المبيعات")
            || (currentUser.UserId != null 
                && await taskRepository.IsLeadAssignedToUserAsync(currentUser.UserId.Value, leadId, ct));
    }
}
