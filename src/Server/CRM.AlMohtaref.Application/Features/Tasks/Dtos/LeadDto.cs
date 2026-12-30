namespace CRM.AlMohtaref.Application.Features.Tasks.Dtos;

public sealed record LeadDto(
    Guid Id,
    string LeadStatus,
    string ContactStatus
);
