using CRM.AlMohtaref.Application.Features.Questions.UpdateQuestion;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Api.Contracts.Features.Questions;

public sealed record UpdateQuestionRequest(QuestionType Type, QuestionTarget? Target, Guid? FieldId, 
    List<QuestionOptionRequest>? Options)
{
    public UpdateQuestionCommand ToCommand(Guid sheetId, Guid questionId) => new(
        sheetId,
        questionId,
        Type,
        Target,
        FieldId,
        Options?.Select(o => o.ToCommand()).ToList()
    );
}