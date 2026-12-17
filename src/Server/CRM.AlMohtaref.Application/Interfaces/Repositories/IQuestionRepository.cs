using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Forms;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface IQuestionRepository : IAddRepository<Question>
{
    record MatchedQuestionResult(Question Question, Guid? OptionSetId, Guid? ConfigurationId);

    Task<Dictionary<string, MatchedQuestionResult>> GetMatchedQuestionsAsync(Guid campaignId, IEnumerable<string> questions, CancellationToken ct = default);
}
