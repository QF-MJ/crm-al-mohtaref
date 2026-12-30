using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class NoteRepository(AppDbContext db) 
    : INoteRepository
{
    public void Add(Note note)
    {
        db.Notes.Add(note);
    }

    public async Task<Note?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        return await db.Notes
            .FirstOrDefaultAsync(n => n.Id == id, ct);
    }
}
