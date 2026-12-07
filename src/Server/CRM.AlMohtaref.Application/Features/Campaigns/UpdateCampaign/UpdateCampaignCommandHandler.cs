using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns;

public class UpdateCampaignCommandHandler(ICampaignRepository campaignRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateCampaignCommand>
{
    public async Task Handle(UpdateCampaignCommand request, CancellationToken cancellationToken)
    {
        var campaign = await campaignRepository.GetByIdAsync(request.Id, cancellationToken);

        if (campaign == null)
        {
            throw new NotFoundException($"الحملة بالمعرف {request.Id} غير موجودة");
        }

        if (campaign.CampaignStatus != CampaignStatus.New &&
            campaign.CampaignStatus != CampaignStatus.NeedsModification)
        {
            throw new ConflictException("لا يمكن تعديل الحملة في حالتها الحالية");
        }


        if (await campaignRepository.ExistsAsync(request.Id, request.Title, cancellationToken))
        {
            throw new ConflictException("عنوان الحملة مستخدم مسبقاً");
        }

        var targetPlatformIds = (request.PlatformIds ?? Enumerable.Empty<Guid>())
            .ToHashSet();

        var removedPlatformCampaignIds = campaign.PlatformCampaigns
            .Where(pc => !targetPlatformIds.Contains(pc.PlatformId))
            .Select(pc => pc.Id)
            .ToList();

        if (removedPlatformCampaignIds.Count > 0 &&  await campaignRepository.HasLeadsAsync(removedPlatformCampaignIds, cancellationToken))
        {
            throw new ConflictException("لا يمكن إزالة منصة تحتوي على عملاء محتملين مرتبطين بها");
        }

        campaign.UpdateDetails(
            request.Title,
            request.Description,
            request.TrackId,
            request.SpreadsheetId,
            request.Budget
        );

        campaign.SynchronizePlatforms(targetPlatformIds);

        await unitOfWork.SaveChangesAsync(cancellationToken);
    }
}
