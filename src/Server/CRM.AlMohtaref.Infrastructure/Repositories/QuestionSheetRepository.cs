using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Questions;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class QuestionSheetRepository(AppDbContext context) : IQuestionSheetRepository
{
    public void Add(QuestionSheet questionSheet)
    {
        context.QuestionSheets.Add(questionSheet);
    }

    public Task<QuestionSheet?> GetBySheetAndQuestionAsync(Guid sheetId, Guid questionId, CancellationToken cancellationToken = default)
    {
        return context.QuestionSheets
            .Include(x => x.Question)
            .Include(x => x.OptionSet)
            .FirstOrDefaultAsync(x => x.SheetId == sheetId && x.QuestionId == questionId, cancellationToken);
    }

    public Task<bool> IsUsedByOtherSheetsAsync(Guid sheetId, Guid questionId, CancellationToken cancellationToken = default)
    {
        return context.QuestionSheets
            .AsNoTracking()
            .AnyAsync(x => x.SheetId != sheetId && x.QuestionId == questionId && x.Question.ConfigurationId != null, cancellationToken);
    }
}