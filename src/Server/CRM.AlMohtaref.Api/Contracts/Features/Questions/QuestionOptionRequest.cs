using CRM.AlMohtaref.Application.Features.Questions.UpdateQuestion;

namespace CRM.AlMohtaref.Api.Contracts.Features.Questions;

public sealed record QuestionOptionRequest(string OptionText, List<Guid> TagIds)
{
    public QuestionOptionCommand ToCommand() => new(OptionText, TagIds);
}