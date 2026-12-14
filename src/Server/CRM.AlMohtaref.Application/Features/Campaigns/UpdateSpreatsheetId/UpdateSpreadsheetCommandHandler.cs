using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Campaigns.UpdateSpreatsheet;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.UpdateSpreadsheet
{
    public class UpdateSpreadsheetCommandHandler(ICampaignRepository campaignRepository
        , IGoogleSheetsService googleSheetsService, IUnitOfWork unitOfWork)
        : IRequestHandler<UpdateSpreadsheetCommand>
    {
        public async Task Handle(UpdateSpreadsheetCommand request, CancellationToken cancellationToken)
        {
            Campaign? campaign = await campaignRepository.GetByIdAsync(request.CampaignId, cancellationToken);

            if (campaign == null)
            {
                throw new NotFoundException($"الحملة ذات المعرّف '{request.CampaignId}' غير موجودة");
            }

            if (campaign.Sheets != null && campaign.Sheets.Count > 0)
            {
                throw new ConflictException("لا يمكن تعديل الرابط لأن الحملة مرتبطة بملفات غوغل شيت بالفعل");
            }

            if (campaign.CampaignStatus != CampaignStatus.Approved && campaign.CampaignStatus != CampaignStatus.InProgress)
            {
                throw new BadRequestException("لا يمكن تحديث رابط الحملة لأن الحملة لم تتم الموافقة عليها بعد");
            }

            string spreadsheetId = googleSheetsService.GetSpreadsheetId(request.Url);

            await googleSheetsService.CheckExistAsync(spreadsheetId, cancellationToken);

            campaign.UpdateSpreadsheetSheetId(spreadsheetId);

            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
