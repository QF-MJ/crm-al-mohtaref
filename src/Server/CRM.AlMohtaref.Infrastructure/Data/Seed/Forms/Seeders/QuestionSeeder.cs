using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Rules;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Forms.Seeders;

// Additive: a question that already exists (same Text) is kept as it is.
internal sealed class QuestionSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public QuestionSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var existing = (await _db.Set<Question>().AsNoTracking().Select(q => q.Text).ToListAsync(_ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var created = 0;
        foreach (var rule in QuestionSeedRules.All.DistinctBy(q => q.Text, StringComparer.OrdinalIgnoreCase))
        {
            if (!existing.Add(rule.Text))
                continue;

            _db.Add(new Question(rule.Text));
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-question] Question: " + created + " new rows");
    }
}
