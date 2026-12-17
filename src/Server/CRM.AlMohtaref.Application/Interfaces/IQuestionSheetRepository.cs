using CRM.AlMohtaref.Domain.Entities.Forms;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface IQuestionSheetRepository
{
    Task<QuestionSheet?> GetBySheetAndQuestionAsync(Guid sheetId, Guid questionId, CancellationToken cancellationToken = default);

    void Add(QuestionSheet questionSheet);
}