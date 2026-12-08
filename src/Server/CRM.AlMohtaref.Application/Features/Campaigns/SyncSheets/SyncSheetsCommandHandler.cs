using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Application.Interfaces.Common;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.SyncSheets;

public class SyncSheetsCommandHandler(ICampaignRepository campaignRepository, IGoogleSheetsService googleSheetsService)
    : IRequestHandler<SyncSheetsCommand>
{
    public async Task Handle(SyncSheetsCommand request, CancellationToken ct)
    {
        var campaign = await campaignRepository.GetByIdAsync(request.CampaignId, ct);

        if(campaign == null || campaign.SpreadsheetId == null)
        {
            throw new NotFoundException("");
        }

        var sheetsName = await googleSheetsService.GetSheetsName(campaign.SpreadsheetId, ct);
        var newSheets = campaign.GetNewSheetsNames(sheetsName);

        if(!newSheets.Any())
        {
            return;
        }

        var questions = await googleSheetsService.GetQuestionsBatchAsync(campaign.SpreadsheetId, newSheets, ct);

    }
}