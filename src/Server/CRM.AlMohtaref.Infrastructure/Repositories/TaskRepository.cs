using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Features.Tasks.Dtos;
using CRM.AlMohtaref.Application.Features.Tasks.GetTasks;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Domain.Extensions;
using CRM.AlMohtaref.Infrastructure.Data;
using CRM.AlMohtaref.Infrastructure.Services.ExternalServices;
using Microsoft.EntityFrameworkCore;


using TaskEntity = CRM.AlMohtaref.Domain.Entities.Tasks.Task;
using TaskType = CRM.AlMohtaref.Domain.Enums.TaskType;
namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class TaskRepository(AppDbContext db)
    : ITaskRepository
{
    // one student of a task, with his contact and his status in the campaign (only the columns the DTO needs)
    private sealed record StudentLink(
        Guid ContactId,
        string? ContactName,
        string PhoneNumber,
        Guid StudentId,
        string? StudentName,
        Guid? LeadId,
        LeadStatus? LeadStatus,
        ContactStatus? ContactStatus
    );

    public void Add(TaskEntity task)
    {
        db.Tasks.Add(task);
    }

    public async Task<bool> IsCampaignTaskAsync(Guid taskId, CancellationToken ct = default)
    {
        return await db.Tasks
            .AsNoTracking()
            .AnyAsync(t => t.Id == taskId && t.TaskType == TaskType.Campaign, ct);
    }

    public async Task<TaskEntity?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        return await db.Tasks
                .Include(t => t.AssignedToUser)
                    .ThenInclude(p => p.UserPermissions)
                    .ThenInclude(u => u.Department)
                .FirstOrDefaultAsync(t => t.Id == id, ct);
    }

    public async Task<TaskEntity?> GetByIdNoTrackingAsync(Guid id, CancellationToken ct = default)
    {
        return await db.Tasks
                .AsNoTracking()         
                .FirstOrDefaultAsync(t => t.Id == id, ct);
    }

    public async Task<TaskDetailsDto?> GetDetailAsync(Guid id, CancellationToken ct = default)
    {
        var h = await db.Tasks
            .AsNoTracking()
            .Where(x => x.Id == id)
            .Select(x => new
            {
                Task = x,
                CampaignId = (Guid?)x.Campaign!.Id
                             ?? (Guid?)x.ParentTask!.Campaign!.Id
                             ?? (Guid?)x.ParentTask!.ParentTask!.Campaign!.Id
            })
            .Select(y => new
            {
                y.Task.Title,
                y.Task.Description,
                y.Task.TaskType,
                y.Task.TaskStatus,
                y.Task.StartTime,
                y.Task.EndTime,
                CreatedById = y.Task.CreatedByUserId,
                CreatedByName = y.Task.CreatedByUser.FullName,
                y.Task.AssignedToUserId,
                AssignedToName = y.Task.AssignedToUser != null ? y.Task.AssignedToUser.FullName : null,
                y.Task.ParentTaskId,
                ParentTitle = y.Task.ParentTask != null ? y.Task.ParentTask.Title : null,
                ParentType = y.Task.ParentTask != null ? (TaskType?)y.Task.ParentTask.TaskType : null,

                Own = y.Task.StudentTasks
                    .Select(st => new
                    {
                        st.Student.Contact.Id,
                        st.Student.Contact.FullName,
                        st.Student.Contact.PhoneNumber,
                        StudentId = st.Student.Id,
                        StudentName = st.Student.FullName,
                        Lead = st.Student.CampaignLeads
                            .Where(l => l.CampaignId == y.CampaignId)
                            .Select(l => new
                            {
                                l.Id,
                                Status = (LeadStatus?)l.Status,
                                ContactStatus = (ContactStatus?)l.ContactStatus
                            })
                            .FirstOrDefault()
                    })
                    .Select(x => new StudentLink(
                        x.Id,
                        x.FullName,
                        x.PhoneNumber,
                        x.StudentId,
                        x.StudentName,
                        x.Lead != null ? x.Lead.Id : Guid.Empty,
                        x.Lead != null ? x.Lead.Status : null,
                        x.Lead != null ? x.Lead.ContactStatus : null))
                    .ToList(),

                Subs = db.Tasks
                    .Where(t => t.TaskType == TaskType.SubTask
                                && (t.ParentTaskId == y.Task.Id || t.ParentTask!.ParentTaskId == y.Task.Id))
                    .OrderBy(t => t.StartTime)
                    .Select(t => new
                    {
                        t.Id,
                        t.TaskStatus,
                        Links = t.StudentTasks
                            .Select(st => new
                            {
                                st.Student.Contact.Id,
                                st.Student.Contact.FullName,
                                st.Student.Contact.PhoneNumber,
                                StudentId = st.Student.Id,
                                StudentName = st.Student.FullName,
                                Lead = st.Student.CampaignLeads
                                    .Where(l => l.CampaignId == y.CampaignId)
                                    .Select(l => new
                                    {
                                        l.Id,
                                        Status = (LeadStatus?)l.Status,
                                        ContactStatus = (ContactStatus?)l.ContactStatus
                                    })
                                    .FirstOrDefault()
                            })
                            .Select(x => new StudentLink(
                                x.Id,
                                x.FullName,
                                x.PhoneNumber,
                                x.StudentId,
                                x.StudentName,
                                x.Lead != null ? x.Lead.Id : Guid.Empty,
                                x.Lead != null ? x.Lead.Status : null,
                                x.Lead != null ? x.Lead.ContactStatus : null))
                            .ToList()
                    })
                    .ToList()
            })
            .FirstOrDefaultAsync(ct);

        if (h == null)
            return null;

        var type = h.TaskType;
        var hideStudents = (h.ParentType ?? type) is TaskType.Issue or TaskType.Placement;

        List<TaskContactDto> ToContacts(IEnumerable<StudentLink> links) => links
            .GroupBy(r => r.ContactId)
            .Select(g => new TaskContactDto(
                g.Key,
                g.First().ContactName!,
                g.First().PhoneNumber,
                hideStudents ? null : g.Select(r => new TaskStudentDto(
                    r.StudentId,
                    r.StudentName!,
                    r.LeadStatus.HasValue && r.LeadStatus.HasValue
                        ? new LeadDto(r.LeadId!.Value, r.LeadStatus.Value.ToLeadStatusString(), r.ContactStatus.Value.ToContactStatusString())
                        : null!
                )).ToList()))
            .ToList();

        List<TaskSubTaskDto>? subTasks = type is TaskType.SubTask or TaskType.Normal
            ? null
            : h.Subs.Select(s => new TaskSubTaskDto(s.Id, s.TaskStatus.ToTaskStatusString(), ToContacts(s.Links))).ToList();

        List<TaskContactDto>? contacts = type == TaskType.SubTask
            ? ToContacts(h.Own)
            : null;

        return new TaskDetailsDto(
            id, h.Title,
            h.Description, type.ToTaskTypeString(),
            h.TaskStatus.ToTaskStatusString(),
            h.StartTime, h.EndTime,
            new TaskUserDto(h.CreatedById, h.CreatedByName!),
            new TaskUserDto(h.AssignedToUserId, h.AssignedToName!),
            h.ParentTaskId == null ? null : new ParentTaskDto(h.ParentTaskId.Value, h.ParentTitle!, h.ParentType!.Value.ToTaskTypeString()),
            subTasks,
            contacts
        );
    }


    public async Task<TasksPageDto> SearchAsync(GetTasksQuery query, CancellationToken ct = default)
    {
        var baseQuery = db.Tasks
            .AsNoTracking()
            .Where(t => (!query.AssignedToUserId.HasValue || t.AssignedToUserId == query.AssignedToUserId.Value)
                && (!query.CreatedByUserId.HasValue || t.CreatedByUserId == query.CreatedByUserId.Value)
                && (!query.DepartmentId.HasValue || (t.AssignedToUser != null && t.AssignedToUser.UserPermissions.Any(p =>
                    p.DepartmentId == query.DepartmentId.Value && (
                        t.TaskType == TaskType.Normal ||
                        t.TaskType == TaskType.SubTask ||
                        (p.Department.Name == "المبيعات" && (t.TaskType == TaskType.Contact || t.TaskType == TaskType.Payment || t.TaskType == TaskType.Placement)) ||
                        (p.Department.Name == "التسويق" && t.TaskType == TaskType.Campaign) ||
                        (p.Department.Name == "خدمة العملاء" && t.TaskType == TaskType.Issue)
                    )
                )))
                && (string.IsNullOrWhiteSpace(query.Title) || t.Title.Contains(query.Title.Trim()))
                && (!query.StartTime.HasValue || t.StartTime >= query.StartTime.Value)
                && (!query.EndTime.HasValue || t.EndTime <= query.EndTime.Value)
            );

        PageDto page = new PageDto(query.PageNumber, false);

        if (query.GroupBySubTask)
        {
            var rawSubTasks = await baseQuery
                .Where(t => t.TaskType == TaskType.SubTask
                    && t.ParentTaskId != null
                    && (query.Type == null || t.ParentTask!.TaskType == query.Type))
                .OrderByDescending(t => t.ParentTask!.EndTime)
                .ThenBy(t => t.ParentTaskId)
                .ThenBy(t => t.Id)
                .Skip((query.PageNumber - 1) * PaginationSettings.PageSize)
                .Take(PaginationSettings.PageSize + 1)
                .Select(t => new
                {
                    ParentId = t.ParentTaskId!.Value,
                    ParentTitle = t.ParentTask!.Title,
                    ParentAssigneeName = t.ParentTask!.AssignedToUser != null ? t.ParentTask.AssignedToUser.FullName : null,
                    ParentStatus = t.ParentTask!.TaskStatus.ToTaskStatusString(),
                    SubTaskId = t.Id,
                    Status = t.TaskStatus,
                    Contacts = t.StudentTasks
                        .Select(st => new GroupContactDto(
                            st.Student.Contact.Id,
                            st.Student.Contact.FullName,
                            st.Student.Contact.PhoneNumber
                        ))
                        .Distinct()
                        .ToList()
                })
                .ToListAsync(ct);

            if (rawSubTasks.Count > PaginationSettings.PageSize)
            {
                page.HasNextPage = true;
                rawSubTasks.RemoveAt(rawSubTasks.Count - 1);
            }

            var groupTasks = rawSubTasks
                .GroupBy(x => new { x.ParentId, x.ParentTitle, x.ParentAssigneeName, x.ParentStatus })
                .ToDictionary(
                    g => g.Key.ParentId,
                    g => new TaskGroupDto(
                        g.Key.ParentTitle,
                        g.Key.ParentAssigneeName,
                        g.Key.ParentStatus,
                        g.Select(x => new GroupSubTaskDto(
                            x.SubTaskId,
                            x.Status.ToTaskStatusString(),
                            x.Contacts
                        )).ToList()
                    )
                );

            return new TasksPageDto(page, groupTasks, null);
        }




        var rawTasks = await baseQuery
            .Where(t => t.TaskType != TaskType.SubTask
                && (query.Type == null || t.TaskType == query.Type))
            .OrderByDescending(t => t.EndTime)
            .ThenBy(t => t.Id)
            .Skip((query.PageNumber - 1) * PaginationSettings.PageSize)
            .Take(PaginationSettings.PageSize + 1)
            .Select(t => new
            {
                t.Id,
                t.Title,
                t.TaskType,
                t.TaskStatus,
                t.EndTime,
                AssignedToUserFullName = t.AssignedToUser != null ? t.AssignedToUser.FullName : null
            })
            .ToListAsync(ct);

        if (rawTasks.Count > PaginationSettings.PageSize)
        {
            page.HasNextPage = true;
            rawTasks.RemoveAt(rawTasks.Count - 1);
        }

        var tasks = rawTasks
            .Select(t => new TaskDto(
                t.Id,
                t.Title,
                t.TaskType.ToTaskTypeString(),
                t.TaskStatus.ToTaskStatusString(),
                t.EndTime,
                t.AssignedToUserFullName
            ))
            .ToList();

        return new TasksPageDto(page, null, tasks);
    }

    public async Task<bool> HasDependenciesAsync(Guid id, CancellationToken ct = default)
    {
        return await db.Tasks
            .AnyAsync(t => t.Id == id && ( t.StudentTasks.Any() 
            || t.SubTasks.Any()), ct);
    }

    public async Task DeleteByIdAsync(Guid id, CancellationToken ct = default)
    {
         await db.Tasks
            .Where(t => t.Id == id)
            .ExecuteDeleteAsync(ct);
    }

    public async Task<bool> ExistsAsync(Guid id, CancellationToken ct = default)
    {
        return await db.Tasks
            .AnyAsync(t => t.Id == id, ct);
    }

    public async Task<bool> IsLeadAssignedToUserAsync(Guid userId, Guid campaignLeadId, CancellationToken ct = default)
    {
        var allowedTypes = new[]
        {
            TaskType.Contact,
            TaskType.Payment,
            TaskType.Placement
        };


        return await db.Tasks.AnyAsync(t =>
            t.AssignedToUserId == userId &&
            allowedTypes.Contains(t.TaskType) &&
            db.CampaignLeads.Any(c =>
                c.Id == campaignLeadId &&
                c.CampaignId == t.ParentTask!.Campaign!.Id &&
                t.SubTasks.Any(st => st.StudentTasks.Any(stt => stt.StudentId == c.StudentId))
            ), ct); 
    }



    public async Task<TaskSummaryDto?> GetByCampaignIdAsync(Guid campaignId, CancellationToken ct = default)
    {
        return await db.Tasks
            .AsNoTracking()
            .Where(t => t.Campaign != null && t.Campaign.Id == campaignId)
            .Select(t => new TaskSummaryDto(t.Id, t.Title))
            .FirstOrDefaultAsync(ct);
    }

    public async Task<bool> UpdateStatusAsync(Guid taskId, Domain.Enums.TaskStatus newStatus, CancellationToken ct = default)
    {
        var affected = await db.Tasks
            .Where(t => t.Id == taskId)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.TaskStatus, newStatus), ct);

        return affected > 0;
    }

    public void AddRange(IList<TaskEntity> tasks)
    {
        db.Tasks.AddRange(tasks);
    }
}