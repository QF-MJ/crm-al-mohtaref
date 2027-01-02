namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public record ActiveCampaignsDto(int Count, decimal TotalBudget, List<DashboardCampaignItemDto> Items);
