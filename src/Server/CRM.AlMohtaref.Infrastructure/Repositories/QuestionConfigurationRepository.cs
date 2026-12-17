using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class QuestionConfigurationRepository(AppDbContext context) : IQuestionConfigurationRepository
{
    public Task<Guid?> FindIdAsync(QuestionType type, QuestionTarget? target, Guid? fieldId, CancellationToken cancellationToken = default)
    {
        return context.QuestionConfigurations
            .AsNoTracking()
            .Where(c => c.Type == type && c.Target == target && c.FieldId == fieldId)
            .Select(c => (Guid?)c.Id)
            .FirstOrDefaultAsync(cancellationToken);
    }
}