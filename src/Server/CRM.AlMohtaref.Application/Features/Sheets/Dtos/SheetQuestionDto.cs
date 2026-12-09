using System.Text.Json.Serialization;
using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Application.Features.Sheets.Dtos;

public record SheetQuestionDto(
    Guid Id,
    string Text,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    QuestionType? Type,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    QuestionTarget? Target,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    Guid? FieldId,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    string? FieldDisplayName,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    List<SheetQuestionOptionDto>? Options
);
