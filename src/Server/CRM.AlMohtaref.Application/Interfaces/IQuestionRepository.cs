
using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface IQuestionRepository
{
    record MatchedQuestionResult(Question Question, Guid? OptionSetId, Guid? ConfigurationId);

    Task<Dictionary<string, MatchedQuestionResult>> GetMatchedQuestionsAsync(Guid campaignId, IEnumerable<string> questions, CancellationToken cancellationToken);

    void Add(Question question);
}
