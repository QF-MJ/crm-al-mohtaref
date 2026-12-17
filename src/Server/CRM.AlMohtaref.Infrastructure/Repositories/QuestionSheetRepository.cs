using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Forms;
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
            .Include(x => x.OptionSet)
            .FirstOrDefaultAsync(x => x.SheetId == sheetId && x.QuestionId == questionId, cancellationToken);
    }
}