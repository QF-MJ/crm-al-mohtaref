using TaskState = CRM.AlMohtaref.Domain.Enums.TaskStatus;
using TaskType = CRM.AlMohtaref.Domain.Enums.TaskType;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Rules;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Tasks.Planning;

internal sealed record PlanTask(Guid Id, Guid? ParentId, string Title, string? Description, TaskType Type,
    TaskState Status, DateTime Start, DateTime End, Guid CreatedBy, Guid ExecutedBy);

internal sealed record TaskPlan(
    List<PlanTask> Tasks,
    List<(Guid Task, Guid Student)> StudentTasks,
    List<(Guid Campaign, Guid Task)> CampaignTasks);

// Builds the whole task plan (tasks, sub-tasks, student links, campaign links) from the lead status of every student.
// Same logic that was in AutoSeeder; it only reads rows (TaskSource) and creates nothing. TaskSeeder, StudentTaskSeeder
// and IssueSeeder each take their part of the same plan, so the ids always match.
internal static class TaskPlanner
{
    // (student, contact, campaign, lead status). The status lives on CampaignLead: one row per student per campaign.
    private static List<(Guid Student, Guid Contact, Guid Campaign, int Status)> CollectLeads(
        TaskSource src, Dictionary<Guid, Guid> contactOfStudent)
    {
        var result = new List<(Guid, Guid, Guid, int)>();
        var seen = new HashSet<(Guid, Guid)>(); // one lead per student per campaign

        foreach (var r in src.Leads)
        {
            if (r.TryGetValue("StudentId", out var s) && s is Guid sid
                && r.TryGetValue("CampaignId", out var c) && c is Guid cid
                && r.TryGetValue("Status", out var st) && st != null
                && contactOfStudent.TryGetValue(sid, out var contactId)
                && seen.Add((sid, cid)))
            {
                result.Add((sid, contactId, cid, Convert.ToInt32(st)));
            }
        }

        return result;
    }

    public static TaskPlan Build(TaskSource src)
    {
        var plan = new List<PlanTask>();
        var studentTaskPlan = new List<(Guid Task, Guid Student)>();
        var campaignTaskPlan = new List<(Guid Campaign, Guid Task)>();
        var result = new TaskPlan(plan, studentTaskPlan, campaignTaskPlan);

        var users = src.Users.Select(r => (Guid)r["Id"]!).ToList();
        var students = src.Students.Where(r => r.TryGetValue("ContactId", out var c) && c is Guid).ToList();
        if (users.Count == 0 || students.Count == 0) return result;

        var nonAdmin = users.Count > 1 ? users.Skip(1).ToList() : users; // the admin (row 0) never creates / executes tasks
        var contactNames = src.Contacts.ToDictionary(r => (Guid)r["Id"]!, r => r.TryGetValue("FullName", out var fn) ? fn as string : null);
        var contactOfStudent = students.ToDictionary(r => (Guid)r["Id"]!, r => (Guid)r["ContactId"]!);
        var studentsByContact = students.GroupBy(r => (Guid)r["ContactId"]!)
            .ToDictionary(g => g.Key, g => g.Select(r => (Guid)r["Id"]!).ToList());

        var campaigns = src.Campaigns
            .Where(r => r.TryGetValue("Id", out var cid) && cid is Guid)
            .Select(r => (Id: (Guid)r["Id"]!, Title: r.TryGetValue("Title", out var ct) ? ct as string : null))
            .ToList();

        // ---- who works where: (user, department name, is manager) from the seeded UserPermission rows
        var departmentNames = src.Departments
            .Where(r => r.TryGetValue("Id", out var depId) && depId is Guid)
            .ToDictionary(r => (Guid)r["Id"]!, r => r.GetValueOrDefault("Name") as string ?? "");

        var permissions = new List<(Guid User, string Department, bool Manager)>();
        foreach (var r in src.Permissions)
        {
            if (r.GetValueOrDefault("UserId") is Guid permUser
                && r.GetValueOrDefault("DepartmentId") is Guid permDept
                && departmentNames.TryGetValue(permDept, out var permDeptName))
            {
                permissions.Add((permUser, permDeptName, r.GetValueOrDefault("Role") is Role permRole && permRole == Role.Manager));
            }
        }

        var managerIds = permissions.Where(p => p.Manager).Select(p => p.User).ToHashSet();
        var allManagers = nonAdmin.Where(u => managerIds.Contains(u)).ToList();
        var employees = nonAdmin.Where(u => !managerIds.Contains(u)).ToList();

        List<Guid> ManagersOf(string department) =>
            allManagers.Where(u => permissions.Any(p => p.User == u && p.Manager && p.Department == department)).ToList();

        List<Guid> EmployeesOf(string department) =>
            employees.Where(u => permissions.Any(p => p.User == u && p.Department == department)).ToList();

        // a pool that is empty (wrong seed data) falls back to a wider pool, so the seed never crashes
        List<Guid> Pool(List<Guid> preferred, List<Guid> fallback, string what)
        {
            if (preferred.Count > 0) return preferred;
            Console.WriteLine("[seed] Task: no " + what + " found, falling back to a wider group");
            return fallback.Count > 0 ? fallback : nonAdmin;
        }

        var salesManagers = ManagersOf(TaskSeedRules.SalesDepartment);

        var salesEmployees = Pool(EmployeesOf(TaskSeedRules.SalesDepartment), employees, "sales employees");
        var marketingEmployees = Pool(EmployeesOf(TaskSeedRules.MarketingDepartment), employees, "marketing employees");
        var serviceEmployees = Pool(EmployeesOf(TaskSeedRules.CustomerServiceDepartment), employees, "customer-service employees");
        var normalExecutors = employees.Count > 0 ? employees : nonAdmin;

        // Normal tasks are the only tasks of Administration / Academic guidance employees, and they are also spread
        // over every other department: the fixed set goes round-robin over these 5 teams
        var adminEmployees = Pool(EmployeesOf(TaskSeedRules.AdminDepartment), employees, "administration employees");
        var academicEmployees = Pool(EmployeesOf(TaskSeedRules.AcademicDepartment), employees, "academic guidance employees");
        var normalTeams = new[] { adminEmployees, academicEmployees, salesEmployees, marketingEmployees, serviceEmployees };

        var salesCreators = Pool(salesManagers, allManagers, "sales managers");
        var serviceCreators = Pool(ManagersOf(TaskSeedRules.CustomerServiceDepartment), allManagers, "customer-service managers");
        var campaignCreators = Pool(allManagers.Where(m => !salesManagers.Contains(m)).ToList(), allManagers, "non-sales managers");
        var normalCreators = Pool(allManagers, nonAdmin, "managers");

        // tasks created / executed so far per user (parent + each sub-task = 1 each)
        var created = nonAdmin.ToDictionary(s => s, _ => 0);
        var executed = nonAdmin.ToDictionary(s => s, _ => 0);

        // the user of the pool with the fewest tasks; ties go to the first one (OrderBy is stable), so it is deterministic
        Guid Least(Dictionary<Guid, int> load, List<Guid> pool) => pool.OrderBy(s => load[s]).First();

        string Name(Guid contact) => contactNames.TryGetValue(contact, out var nm) && !string.IsNullOrWhiteSpace(nm) ? nm : contact.ToString()[..8];
        string Cut(string text) => text.Length > 200 ? text[..200] : text;

        // one task + its sub-tasks. parentTaskId is the parent of the task itself (the Campaign task for stage tasks).
        // creators / executors = the pools the creator and the executor are taken from (the sub-tasks share them).
        void AddBatch(Guid? parentTaskId, TaskType type, TaskState status, string title, int stage, int chunk,
            List<(string Title, List<Guid> Students)> subs, List<Guid> creators, List<Guid> executors)
        {
            var (start, end) = TaskSeedRules.Window(status, stage, chunk);
            var weight = 1 + subs.Count;

            var createdBy = Least(created, creators);
            created[createdBy] += weight;

            // AssignedToUserId is non-nullable: every task gets an executor, even pending ones.
            var executedBy = Least(executed, executors);
            executed[executedBy] += weight;

            var parentId = TaskSeedRules.StableGuid("Task", plan.Count);
            plan.Add(new PlanTask(parentId, parentTaskId, Cut(title), TaskSeedRules.SampleText, type, status, start, end, createdBy, executedBy));

            foreach (var (subTitle, studentIds) in subs)
            {
                var id = TaskSeedRules.StableGuid("Task", plan.Count);
                plan.Add(new PlanTask(id, parentId, Cut(subTitle), null, TaskType.SubTask, status, start, end, createdBy, executedBy));
                foreach (var sid in studentIds) studentTaskPlan.Add((id, sid));
            }
        }

        var leadsByCampaign = CollectLeads(src, contactOfStudent).ToLookup(l => l.Campaign);
        var stages = TaskSeedRules.Stages;
        var states = TaskSeedRules.States;
        var index = 0;

        // ---- one Campaign task per Campaign. Its stage tasks are built from the leads OF THAT CAMPAIGN:
        //      stage task (parent = campaign task) -> one sub-task per contact -> that contact's students.
        //      The Campaign task itself has no SubTask children: only the stage tasks.
        foreach (var (campaignId, campaignTitle) in campaigns)
        {
            var label = string.IsNullOrWhiteSpace(campaignTitle) ? campaignId.ToString()[..8] : campaignTitle;

            // the campaign task is added first (its id is the parent of the stage tasks);
            // status / dates are filled below, once its stage tasks are known.
            // Created by a manager who is not a sales manager, executed by a marketing employee.
            var campaignIndex = plan.Count;
            var campaignTaskId = TaskSeedRules.StableGuid("Task", campaignIndex);
            var campaignCreator = Least(created, campaignCreators);
            created[campaignCreator]++;
            var campaignExecutor = Least(executed, marketingEmployees);
            executed[campaignExecutor]++;
            plan.Add(new PlanTask(campaignTaskId, null, Cut(TaskSeedRules.TaskTitles["Campaign"] + label), TaskSeedRules.SampleText,
                TaskType.Campaign, TaskState.Pending, TaskSeedRules.RefDate, TaskSeedRules.RefDate, campaignCreator, campaignExecutor));
            campaignTaskPlan.Add((campaignId, campaignTaskId));

            var buckets = new Dictionary<(TaskType, TaskState, Guid), List<Guid>>();
            var order = new List<(TaskType Stage, TaskState Status, Guid Contact)>();

            foreach (var lead in leadsByCampaign[campaignId])
                foreach (var (leadStage, leadState) in TaskSeedRules.Chain(lead.Status, index++))
                {
                    var key = (leadStage, leadState, lead.Contact);
                    if (!buckets.TryGetValue(key, out var list))
                    {
                        buckets[key] = list = new List<Guid>();
                        order.Add(key);
                    }
                    list.Add(lead.Student);
                }

            // stage tasks: always children of the Campaign task, created by sales managers, executed by sales employees
            for (var si = 0; si < stages.Length; si++)
                foreach (var st in states)
                {
                    var stage = stages[si];
                    var subs = order.Where(k => k.Stage == stage && k.Status == st)
                        .Select(k => (TaskSeedRules.SubTaskPrefix[stage.ToString()] + Name(k.Contact), buckets[(k.Stage, k.Status, k.Contact)]))
                        .ToList();

                    for (var chunk = 0; chunk * TaskSeedRules.SubTasksPerParent < subs.Count; chunk++)
                        AddBatch(campaignTaskId, stage, st,
                            TaskSeedRules.TaskTitles[stage.ToString()] + " - " + label + " (" + (chunk + 1) + ")", si, chunk,
                            subs.Skip(chunk * TaskSeedRules.SubTasksPerParent).Take(TaskSeedRules.SubTasksPerParent).ToList(),
                            salesCreators, salesEmployees);
                }

            // finish the campaign task from its stage tasks
            var kids = plan.Where(p => p.ParentId == campaignTaskId).ToList();

            var campaignState = kids.Count == 0 || kids.All(p => p.Status == TaskState.Pending) ? TaskState.Pending
                : kids.All(p => p.Status == TaskState.Completed) ? TaskState.Completed
                : TaskState.InProgress;

            var campaignStart = TaskSeedRules.RefDate.AddDays(1).Date;
            var campaignEnd = TaskSeedRules.RefDate.AddDays(15).Date;
            if (kids.Count > 0)
            {
                campaignStart = kids.Min(p => p.Start);
                campaignEnd = kids.Max(p => p.End);
            }

            plan[campaignIndex] = plan[campaignIndex] with
            {
                Status = campaignState,
                Start = campaignStart,
                End = campaignEnd
            };
        }

        // ---- Normal: standalone, no sub-tasks. Created by any manager, executed by any employee.
        // ---- Issue: sub-tasks only (one per contact; the contacts come from the students linked to the sub-task).
        //      Created by customer-service managers, executed by customer-service employees.
        // The first 16 are the fixed set (8 statuses x 2 types); after that more are added, one by one, until
        // every employee executes at least TaskSeedRules.MinTasksPerEmployee tasks. Issue tasks are only added while
        // some customer-service employee is still below that number, everything else is filled with Normal tasks.
        var contactIds = studentsByContact.Keys.ToList();
        var generalStatuses = TaskSeedRules.GeneralStatuses;

        var normalCount = 0;
        var issueCount = 0;

        for (var g = 0; g < 5000; g++)
        {
            if (g >= 16 && normalExecutors.All(e => executed[e] >= TaskSeedRules.MinTasksPerEmployee)) break;

            TaskType type;
            if (g < 16) type = g % 2 == 0 ? TaskType.Normal : TaskType.Issue;
            else type = g % 2 == 1 && serviceEmployees.Any(e => executed[e] < TaskSeedRules.MinTasksPerEmployee) ? TaskType.Issue : TaskType.Normal;

            var k = type == TaskType.Normal ? normalCount++ : issueCount++; // position inside its type
            var status = generalStatuses[k % generalStatuses.Length];

            if (type == TaskType.Normal)
            {
                // fixed set: round-robin over the departments (every department gets normal tasks);
                // fill phase: the least-loaded employee overall, which is always an administration / academic
                // employee first, because they have no other task type
                var executors = g < 16 ? normalTeams[k % normalTeams.Length] : normalExecutors;

                AddBatch(null, type, status, TaskSeedRules.TaskTitles["Normal"] + " (" + (k + 1) + ")", 0, k,
                    new List<(string Title, List<Guid> Students)>(), normalCreators, executors);
            }
            else
            {
                var subs = Enumerable.Range(0, 2 + k % 2)
                    .Select(j => contactIds[(g * 3 + j) % contactIds.Count]).Distinct()
                    .Select(cid => (Title: TaskSeedRules.SubTaskPrefix["General"] + Name(cid), Students: studentsByContact[cid]))
                    .ToList();

                AddBatch(null, type, status, TaskSeedRules.TaskTitles["Issue"] + " (" + (k + 1) + ")", 0, k,
                    subs, serviceCreators, serviceEmployees);
            }
        }

        return result;
    }
}
