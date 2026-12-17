using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class QuestionRepository(AppDbContext db) : IQuestionRepository
{
    public void Add(Question question)
    {
        db.Questions.Add(question);
    }

    public async Task<Dictionary<string, IQuestionRepository.MatchedQuestionResult>> GetMatchedQuestionsAsync(Guid campaignId, IEnumerable<string> questions, CancellationToken cancellationToken = default)
    {
        var questionsHash = questions.ToHashSet(StringComparer.OrdinalIgnoreCase);

        if (questionsHash.Count == 0)
            return new Dictionary<string, IQuestionRepository.MatchedQuestionResult>(StringComparer.OrdinalIgnoreCase);

        var results = await db.Questions
            .Where(q => questionsHash.Contains(q.Text))
            .Select(q => new
            {
                Question = q,
                LatestSetup = q.QuestionSheets
                    .OrderByDescending(qs => qs.Sheet.CampaignId == campaignId)
                    .Select(qs => new { qs.OptionSetId, qs.ConfigurationId })
                    .FirstOrDefault()
            })
            .ToListAsync(cancellationToken);

        return results.ToDictionary(
            x => x.Question.Text,
            x => new IQuestionRepository.MatchedQuestionResult(
                x.Question,
                x.LatestSetup?.OptionSetId,
                x.LatestSetup?.ConfigurationId),
            StringComparer.OrdinalIgnoreCase
        );
    }
}
