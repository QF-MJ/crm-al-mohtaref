using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Planning;
using Microsoft.EntityFrameworkCore;
using DomainTask = CRM.AlMohtaref.Domain.Entities.Tasks.Task;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Seeders;

// Task: built from the users / permissions / departments / students / contacts / campaigns / leads (all created by AutoSeeder).
// Same behaviour as before the split: when the Tasks table already has rows nothing is inserted (the plan is all-or-nothing).
// Then every Campaign without a TaskId is linked to its Campaign task (only an empty TaskId is filled, nothing else is changed).
internal sealed class TaskSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public TaskSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        var plan = TaskPlanner.Build(await TaskSource.LoadAsync(_db, _ct));
        if (plan.Tasks.Count == 0)
        {
            Console.WriteLine("[seed-task] Task: skipped (no users or students yet, run the general seeder first)");
            return;
        }

        var created = 0;
        if (!await _db.Set<DomainTask>().IgnoreQueryFilters().AnyAsync(_ct))
        {
            foreach (var t in plan.Tasks)
                _db.Add(new DomainTask
                {
                    Id = t.Id,
                    ParentTaskId = t.ParentId,
                    Title = t.Title,
                    Description = t.Description,
                    TaskType = t.Type,
                    TaskStatus = t.Status,
                    StartTime = t.Start,
                    EndTime = t.End < t.Start ? t.Start : t.End,
                    CreatedByUserId = t.CreatedBy,
                    AssignedToUserId = t.ExecutedBy
                });

            await _db.SaveChangesAsync(_ct);
            created = plan.Tasks.Count;
        }

        _db.ChangeTracker.Clear();

        var linked = await LinkCampaignsAsync(plan);
        _db.ChangeTracker.Clear();

        Console.WriteLine("[seed-task] Task: " + created + " new rows, " + linked + " campaigns linked to their Campaign task");
    }

    // Campaign.TaskId (optional FK) cannot be filled while the campaigns are inserted: the tasks are built from the
    // leads, which need the campaigns. So it is filled here, once the tasks are saved.
    private async Task<int> LinkCampaignsAsync(TaskPlan plan)
    {
        if (plan.CampaignTasks.Count == 0) return 0;

        var campaignIds = plan.CampaignTasks.Select(x => x.Campaign).ToList();
        var taskIds = plan.CampaignTasks.Select(x => x.Task).ToList();

        var existingTasks = (await _db.Set<DomainTask>().IgnoreQueryFilters()
                .Where(t => taskIds.Contains(t.Id))
                .Select(t => t.Id)
                .ToListAsync(_ct))
            .ToHashSet();

        var campaigns = await _db.Set<Campaign>().IgnoreQueryFilters().Where(c => campaignIds.Contains(c.Id)).ToListAsync(_ct);
        var taskOf = plan.CampaignTasks.ToDictionary(x => x.Campaign, x => x.Task);

        var linked = 0;
        foreach (var campaign in campaigns)
        {
            var entry = _db.Entry(campaign);
            if (entry.Metadata.FindProperty("TaskId") == null) return 0;

            var property = entry.Property("TaskId");
            if (property.CurrentValue != null || !existingTasks.Contains(taskOf[campaign.Id])) continue;

            property.CurrentValue = taskOf[campaign.Id];
            linked++;
        }

        if (linked > 0)
            await _db.SaveChangesAsync(_ct);

        return linked;
    }
}
