namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public record DashboardTaskItemDto(Guid Id, string Title, string Type, string Status, DateTime EndTime);
