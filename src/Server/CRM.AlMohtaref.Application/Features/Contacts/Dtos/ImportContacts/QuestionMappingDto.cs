using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

// One mapped question of a sheet: how the answer in that column must be handled.
public record QuestionMappingDto(
    string QuestionText,
    QuestionType Type,
    QuestionTarget? Target,
    string? FieldName,
    List<OptionMappingDto> Options
);

public record OptionMappingDto(string Text, List<Guid> TagIds);