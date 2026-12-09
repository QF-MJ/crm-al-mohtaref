namespace CRM.AlMohtaref.Application.Features.Questions.UpdateQuestion;

public record QuestionOptionCommand(
     string OptionText,
     List<Guid> TagIds
);