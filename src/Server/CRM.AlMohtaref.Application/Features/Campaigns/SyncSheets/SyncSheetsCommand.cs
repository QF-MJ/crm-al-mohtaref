using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.SyncSheets;

public record SyncSheetsCommand(Guid CampaignId) : IRequest;
