
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.AddSpreatSheet;

    public sealed record AddSpreatSheetCommand(Guid campaignId , string url) : IRequest;

