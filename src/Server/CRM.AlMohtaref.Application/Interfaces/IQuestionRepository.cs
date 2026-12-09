
using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface IQuestionRepository
{

    Task<Dictionary<string, (Question Question, Guid? OptionSetId)>> GetMatchedQuestionsWithOptionSetAsync(Guid campaignId, IEnumerable<string> questions, CancellationToken cancellationToken);

    void Add(Question question);
}
