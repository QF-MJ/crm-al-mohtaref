using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class OptionSetRepository(AppDbContext context) : IOptionSetRepository
{
    public Task<Guid?> GetIdByHashAsync(string hash, CancellationToken cancellationToken = default)
    {
        return context.OptionSets
            .AsNoTracking()
            .Where(s => s.ContentHash == hash)
            .Select(s => (Guid?)s.Id)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public void Add(OptionSet optionSet)
    {
        context.OptionSets.Add(optionSet);
    }

    public async Task<bool> IsUsedByOtherAsync(Guid optionSetId, Guid questionSheetId, CancellationToken cancellationToken)
    {
        return await context.QuestionSheets
            .AnyAsync(x => x.OptionSetId == optionSetId && x.Id != questionSheetId, cancellationToken);
    }

    public void Delete(OptionSet optionSet)
    {
        context.OptionSets.Remove(optionSet);
    }
}