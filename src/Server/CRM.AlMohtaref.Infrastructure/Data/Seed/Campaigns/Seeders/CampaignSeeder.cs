using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Students;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Campaigns.Rules;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Users;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Campaigns.Seeders;

// Campaign: needs Track and the admin User (CreatedByUserId), both created by the general seeder.
// Additive: a campaign with the same Title or the same SpreadsheetId is kept. No lead / client data is added.
// The only change to an existing row: the fake campaigns of AutoSeeder get SpreadsheetId = null.
internal sealed class CampaignSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public CampaignSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var campaigns = await _db.Set<Campaign>().AsNoTracking()
            .Select(c => new { c.Title, c.SpreadsheetId })
            .ToListAsync(_ct);

        var titles = campaigns.Select(c => c.Title).ToHashSet(StringComparer.OrdinalIgnoreCase);
        var spreadsheets = campaigns.Where(c => c.SpreadsheetId != null).Select(c => c.SpreadsheetId!).ToHashSet();

        var tracks = await _db.Set<Track>().AsNoTracking()
            .ToDictionaryAsync(t => t.Name, t => t.Id, StringComparer.OrdinalIgnoreCase, _ct);

        var cleared = 0;
        var fakeTitles = CampaignSeedRules.WithoutSpreadsheet;
        var fakes = await _db.Set<Campaign>()
            .Where(c => fakeTitles.Contains(c.Title) && c.SpreadsheetId != null)
            .ToListAsync(_ct);
        foreach (var fake in fakes)
        {
            _db.Entry(fake).Property(c => c.SpreadsheetId).CurrentValue = null;
            cleared++;
        }

        if (cleared > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();

        var created = 0;
        foreach (var rule in CampaignSeedRules.Campaigns)
        {
            if (titles.Contains(rule.Title) || rule.SpreadsheetId != null && spreadsheets.Contains(rule.SpreadsheetId))
                continue;

            if (!tracks.TryGetValue(rule.TrackName, out var trackId))
                throw new InvalidOperationException(
                    "Seed: Campaign needs Track \"" + rule.TrackName + "\". Run the general seeder first.");

            var adminId = await _db.Set<User>().AsNoTracking()
                .Where(u => u.AccountName == AdminSeedRules.Account)
                .Select(u => (Guid?)u.Id)
                .FirstOrDefaultAsync(_ct);

            if (adminId == null)
                throw new InvalidOperationException(
                    "Seed: Campaign needs the admin user \"" + AdminSeedRules.Account + "\". Run the general seeder first.");

            var campaign = new Campaign(rule.Id, rule.Title, trackId, adminId.Value, rule.Status, rule.Description);

            if (rule.SpreadsheetId != null)
                campaign.UpdateSpreadsheetSheetId(rule.SpreadsheetId);

            _db.Add(campaign);
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-campaign] Campaign: " + created + " new rows, " + cleared + " spreadsheet ids cleared");
    }
}
