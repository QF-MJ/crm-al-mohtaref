
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using MediatR;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Features.Campaigns.AddSpreatSheet
{
    public class AddSpreatSheetCommandHandler(ICampaignRepository campaignRepository 
        , IGoogleSheetsService googleSheetsService
        , IUnitOfWork unitOfWork) : IRequestHandler<AddSpreatSheetCommand>
    {


        public async Task Handle(AddSpreatSheetCommand request, CancellationToken cancellationToken)
        {

            Campaign? campaign = await campaignRepository.GetByIdAsync(request.campaignId, cancellationToken);

            if (campaign == null)
            {
                throw new NotFoundException("");
            }

            if(campaign.CampaignStatus != CampaignStatus.Approved)
            {
                throw new BadRequestException("Campaign is not approved yet");
            }

            if(campaign.SpreadsheetId != null)
            {
                throw new ConflictException("Campaign already has a spreadsheet");
            }

            string spreatedSheetId = googleSheetsService.GetSpreatedSheetId(request.url);

            await googleSheetsService.CheckExistAsync(spreatedSheetId , cancellationToken);

            campaign.AddSpreatedASheetId(spreatedSheetId);

            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
