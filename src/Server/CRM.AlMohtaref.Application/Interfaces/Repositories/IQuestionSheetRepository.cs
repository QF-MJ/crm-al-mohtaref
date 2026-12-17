using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Forms;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface IQuestionSheetRepository : IAddRepository<QuestionSheet>
{
    Task<QuestionSheet?> GetBySheetAndQuestionAsync(Guid sheetId, Guid questionId, CancellationToken ct = default);
}
