using CRM.AlMohtaref.Application.Common.Dtos;

namespace CRM.AlMohtaref.Application.Features.Issues.Dtos;

public sealed record IssuesPageDto(
    PageDto Page,
    List<IssueDto> Issues
);
