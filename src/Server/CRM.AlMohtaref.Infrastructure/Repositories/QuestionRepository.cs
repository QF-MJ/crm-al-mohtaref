using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Questions;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class QuestionRepository(AppDbContext db) 
    : IQuestionRepository
{
    public void Add(Question question)
    {
        db.Questions.Add(question);
    }

    public async Task<Dictionary<string, (Question Question, Guid? OptionSetId)>> GetMatchedQuestionsWithOptionSetAsync(Guid campaignId, IEnumerable<string> questions, CancellationToken cancellationToken)
    {
        var questionsHash = questions
            .ToHashSet();

        var results = await db.Questions
            .Where(q => questionsHash.Contains(q.Text))
            .Select(q => new
            {
                Question = q,
                OptionSetId = q.QuestionSheets
                    .OrderByDescending(qs => qs.Sheet.CampaignId == campaignId)
                    .Select(qs => qs.OptionSetId)
                    .FirstOrDefault()
            })
            .ToListAsync();


        return results.ToDictionary
        (
            x => x.Question.Text,
            x => (x.Question, x.OptionSetId)
        );
    }
}
