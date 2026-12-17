using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Tags;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class TagRepository(AppDbContext db)
    : ITagRepository
{
    public void Add(Tag tag)
    {
        db.Tags.Add(tag);
    }

    public async Task<bool> AllExistAsync(IReadOnlyCollection<Guid>? tagIds, CancellationToken ct)
    { 
        if (tagIds is null)
            return true;
        if (tagIds.Count == 0)
            return true;

        var existingCount = await db.Tags
            .CountAsync(t => tagIds.Contains(t.Id), ct);
        return existingCount == tagIds.Count;
    }

    public async Task<bool> ExistsAsync(string name, CancellationToken ct = default)
    {
        return await db.Tags
            .AnyAsync(t => t.Name == name);

    }
}
