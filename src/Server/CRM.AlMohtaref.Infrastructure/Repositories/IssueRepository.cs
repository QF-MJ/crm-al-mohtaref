using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Issues;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class IssueRepository(AppDbContext context) : IIssueRepository
{
    public async Task<Issue?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        return await context.Issues.FirstOrDefaultAsync(i => i.Id == id, ct);
    }
}
