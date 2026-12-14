using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface IQuestionSheetRepository
{
    Task<QuestionSheet?> GetBySheetAndQuestionAsync(Guid sheetId, Guid questionId, CancellationToken cancellationToken = default);

    Task<bool> IsUsedByOtherSheetsAsync(Guid sheetId, Guid questionId, CancellationToken cancellationToken = default);

    void Add(QuestionSheet questionSheet);
}