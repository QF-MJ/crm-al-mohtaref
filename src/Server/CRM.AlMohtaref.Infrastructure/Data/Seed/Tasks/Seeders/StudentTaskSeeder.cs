using CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Planning;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Rules;
using Microsoft.EntityFrameworkCore;
using DomainTask = CRM.AlMohtaref.Domain.Entities.Tasks.Task;
using StudentTask = CRM.AlMohtaref.Domain.Entities.Tasks.StudentTask;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Seeders;

// StudentTask: needs Task (TaskSeeder). Same behaviour as before the split: nothing is inserted when the table has rows.
// Only pairs whose Task exists in the database are inserted.
internal sealed class StudentTaskSeeder
{
    private readonly AppDbContext _db;
    private readonly CancellationToken _ct;

    public StudentTaskSeeder(AppDbContext db, CancellationToken ct)
    {
        _db = db;
        _ct = ct;
    }

    public async Task RunAsync()
    {
        _db.ChangeTracker.Clear();

        if (await _db.Set<StudentTask>().IgnoreQueryFilters().AnyAsync(_ct))
        {
            Console.WriteLine("[seed-student-task] StudentTask: 0 new rows (the table already has rows)");
            return;
        }

        var plan = TaskPlanner.Build(await TaskSource.LoadAsync(_db, _ct));

        var existingTasks = (await _db.Set<DomainTask>().IgnoreQueryFilters().Select(t => t.Id).ToListAsync(_ct)).ToHashSet();
        if (existingTasks.Count == 0 && plan.StudentTasks.Count > 0)
            throw new InvalidOperationException("Seed: StudentTask needs Task rows. Run Task first.");

        var created = 0;
        foreach (var (taskId, studentId) in plan.StudentTasks)
        {
            if (!existingTasks.Contains(taskId)) continue;

            var entry = _db.Add(new StudentTask
            {
                Id = StudentTaskSeedRules.IdOf(created),
                TaskId = taskId,
                StudentId = studentId
            });
            entry.Property("TaskType").CurrentValue = StudentTaskSeedRules.LinkedTaskType;
            created++;
        }

        if (created > 0)
            await _db.SaveChangesAsync(_ct);

        _db.ChangeTracker.Clear();
        Console.WriteLine("[seed-student-task] StudentTask: " + created + " new rows");
    }
}
