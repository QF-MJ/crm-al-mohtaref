using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Contacts;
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

    public async Task<bool> ExistsAsync(string name, CancellationToken ct = default)
    {
        return await db.Tags
            .AnyAsync(t => t.Name == name);
    }
}
