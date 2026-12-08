
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using MediatR;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Features.Campaigns.UpdateSpreatsheet
{
    public class UpdateSpreatsheetCommandHandler(ICampaignRepository campaignRepository 
        ,IGoogleSheetsService googleSheetsService, IUnitOfWork unitOfWork) 
        : IRequestHandler<UpdateSpreatsheetCommand>
    {


        public async Task Handle(UpdateSpreatsheetCommand request, CancellationToken cancellationToken)
        {

            Campaign? campaign = await campaignRepository.GetByIdAsync(request.CampaignId, cancellationToken);

            if (campaign == null)
            {
                throw new NotFoundException("");
            }

            if(campaign.CampaignStatus != CampaignStatus.Approved)
            {
                throw new BadRequestException("Campaign is not approved yet");
            }

            if(campaign.Sheets == null || campaign.Sheets.Count == 0)
            {
                throw new ConflictException("Campaign already has a spreadsheet");
            }

            string spreatedSheetId = googleSheetsService.GetSpreadsheetId(request.Url);

            await googleSheetsService.CheckExistAsync(spreatedSheetId , cancellationToken);

            campaign.UpdateSpreatedASheetId(spreatedSheetId);

            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
