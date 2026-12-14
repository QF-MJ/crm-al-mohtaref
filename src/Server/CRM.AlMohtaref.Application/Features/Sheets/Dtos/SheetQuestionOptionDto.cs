namespace CRM.AlMohtaref.Application.Features.Sheets.Dtos;

public record SheetQuestionOptionDto(
    Guid Id,
    string OptionText,
    List<SheetOptionTagDto> Tags
);