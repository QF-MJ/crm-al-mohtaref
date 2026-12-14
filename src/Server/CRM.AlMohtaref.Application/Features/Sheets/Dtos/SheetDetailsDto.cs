namespace CRM.AlMohtaref.Application.Features.Sheets.Dtos;

public record SheetDetailsDto(
Guid Id,
string Name,
List<SheetQuestionDto> Questions
);
