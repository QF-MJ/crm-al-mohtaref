using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public sealed class TagRepository(AppDbContext context) : ITagRepository
{
    public async Task<bool> AllExistAsync(IReadOnlyCollection<Guid>? tagIds, CancellationToken ct)
    {
        if (tagIds is null)
            return true;
        if (tagIds.Count == 0)
            return true;

        var existingCount = await context.Tags
            .CountAsync(t => tagIds.Contains(t.Id), ct);

        return existingCount == tagIds.Count;
    }
}