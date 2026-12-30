using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Planning;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Rules;
using Microsoft.EntityFrameworkCore;
using DomainTask = CRM.AlMohtaref.Domain.Entities.Tasks.Task;
using IssueEntity = CRM.AlMohtaref.Domain.Entities.Issues.Issue;
using TaskState = CRM.AlMohtaref.Domain.Enums.TaskStatus;
using TaskType = CRM.AlMohtaref.Domain.Enums.TaskType;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Issues;

// Issue: needs Task (TaskSeeder). One Issue per Task of type Issue. Same behaviour as before the split:
// nothing is inserted when the Issues table already has rows.
internal sealed class IssueSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public IssueSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        if (await _db.Set<IssueEntity>().IgnoreQueryFilters().AnyAsync(_ct))
        {
            Console.WriteLine("[seed-issue] Issue: 0 new rows (the table already has rows)");
            return;
        }

        var tasks = (await _db.Set<DomainTask>().IgnoreQueryFilters().AsNoTracking()
                .Where(t => t.TaskType == TaskType.Issue)
                .ToListAsync(_ct))
            .OrderBy(t => SeedRows.IndexOf("Task", t.Id))
            .ThenBy(t => t.Id)
            .ToList();

        var created = 0;
        foreach (var task in tasks)
        {
            var title = !string.IsNullOrEmpty(task.Title) ? task.Title : TaskSeedRules.TaskTitles["Issue"];
            var description = task.Description ?? TaskSeedRules.SampleText;

            var issue = new IssueEntity(title, description, IssueType.Student, task.Id, task.CreatedByUserId, IssueSeedRules.StateOf(task.TaskStatus, created));
            issue.Id = IssueSeedRules.IdOf(created);

            var entry = _db.Add(issue);
            entry.Property("TaskType").CurrentValue = TaskType.Issue;
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-issue] Issue: " + created + " new rows");
    }
}
