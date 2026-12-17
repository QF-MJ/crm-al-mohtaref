using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface IQuestionConfigurationRepository
{
    Task<Guid?> FindIdAsync(QuestionType type, QuestionTarget? target, Guid? fieldId, CancellationToken cancellationToken = default);
}