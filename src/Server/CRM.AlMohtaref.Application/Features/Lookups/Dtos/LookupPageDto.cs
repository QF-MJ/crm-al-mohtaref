using CRM.AlMohtaref.Application.Common.Dtos;

namespace CRM.AlMohtaref.Application.Features.Lookups.Dtos;

public sealed record LookupPageDto(
    IEnumerable<LookupItemDto> Items,
    PageDto Page
);
