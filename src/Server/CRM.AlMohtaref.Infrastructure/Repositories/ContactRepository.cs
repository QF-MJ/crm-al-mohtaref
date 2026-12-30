using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.ContactSection;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.StudentSection;
using CRM.AlMohtaref.Application.Features.Contacts.GetContact;
using CRM.AlMohtaref.Application.Features.Contacts.GetContacts;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Entities.Students;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Domain.Extensions;
using CRM.AlMohtaref.Infrastructure.Data;
using CRM.AlMohtaref.Infrastructure.Services.ExternalServices;
using Microsoft.EntityFrameworkCore;
using System.Linq.Expressions;

using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Infrastructure.Repositories
{
    public class ContactRepository(AppDbContext db)
        : IContactRepository
    {
        public async Task<bool> ValidateContactsWithStudentsAsync(Dictionary<Guid, List<Guid>> contactStudentsMap, CancellationToken ct = default)
        {
            var requestedPairs = contactStudentsMap
                 .SelectMany(kvp => kvp.Value.Distinct().Select(studentId => new { ContactId = kvp.Key, StudentId = studentId }))
                 .ToList();

            if (requestedPairs.Count == 0)
                return true;

            var contactIds = contactStudentsMap.Keys.Distinct().ToList();
            var allStudentIds = requestedPairs.Select(p => p.StudentId).Distinct().ToList();

            var validPairs = await db.Students
                .AsNoTracking()
                .Where(s => contactIds.Contains(s.ContactId) && allStudentIds.Contains(s.Id))
                .Select(s => new { s.ContactId, StudentId = s.Id })
                .ToListAsync(ct);

            return requestedPairs.All(req => validPairs.Contains(req));
        }
       
        public async Task<ContactsPageDto> SearchAsync(GetContactsQuery query, CancellationToken ct)
        {
            var items = await BuildFilteredContactsQuery(query)
                .Skip((query.PageNumber - 1) * PaginationSettings.PageSize)
                .Take(PaginationSettings.PageSize + 1)
                .ToListAsync(ct);

            PageDto page = new PageDto(query.PageNumber, false);

            if (items.Count > PaginationSettings.PageSize)
            {
                page.HasNextPage = true;
                items.RemoveAt(items.Count - 1);
            }

            return new ContactsPageDto(items, page);
        }

        public async Task<List<ContactItemDto>> GetContactsForDistributionAsync(Guid? campaignId, Guid? trackId, LeadStatus? leadStatus, ContactStatus? contactStatus, PaymentStatus? paymentStatus, IReadOnlyCollection<Guid>? tagIds,
            int maxCount, CancellationToken ct = default)
        {
            var query = new GetContactsQuery(
                CampaignId: campaignId,
                TrackId: trackId,
                LeadStatus: leadStatus,
                ContactStatus: contactStatus,
                PaymentStatus: paymentStatus,
                TagIds: tagIds?.ToList()
            );

            return await BuildFilteredContactsQuery(query)
                .Take(maxCount)
                .ToListAsync(ct);
        }

        private IQueryable<ContactItemDto> BuildFilteredContactsQuery(GetContactsQuery query)
        {
            bool hasStudentFilters = query.CampaignId != null
                || query.TrackId != null
                || query.LeadStatus != null
                || query.ContactStatus != null
                || query.PaymentStatus != null
                || (query.TagIds != null && query.TagIds.Any())
                || query.StudentName != null;

            Expression<Func<Student, bool>> studentFilter = s => !hasStudentFilters || (
                (query.StudentName == null || s.FullName.Contains(query.StudentName))
                && (
                    query.TagIds == null
                    || !query.TagIds.Any()
                    || query.TagIds.All(tagId =>
                        s.Contact.ContactTags.Any(ct => ct.TagId == tagId)
                        || s.StudentTags.Any(st => st.TagId == tagId))
                )
                && (
                    (query.CampaignId == null && query.TrackId == null && query.LeadStatus == null && query.ContactStatus == null)
                    || s.CampaignLeads.Any(cl =>
                        (query.CampaignId == null || cl.Campaign.Id == query.CampaignId)
                        && (query.TrackId == null || cl.Campaign.TrackId == query.TrackId)
                        && (query.LeadStatus == null || cl.Status == query.LeadStatus)
                        && (query.ContactStatus == null || cl.ContactStatus == query.ContactStatus))
                )
                && (query.PaymentStatus == null || s.Enrollments.Any( p => p.PaymentStatus == query.PaymentStatus))
            );

            return db.Contacts
                .AsNoTracking()
                .Where(c => (query.ContactName == null || c.FullName.Contains(query.ContactName))
                    && (query.PhoneNumber == null || c.PhoneNumber.Contains(query.PhoneNumber))
                    && (!hasStudentFilters || c.Students.AsQueryable().Any(studentFilter))
                )
                .OrderBy(c => c.Id)
                .Select(c => new ContactItemDto
                {
                    Id = c.Id,
                    Name = c.FullName,
                    Students = c.Students
                        .AsQueryable()
                        .Where(studentFilter)
                        .Select(s => new ContactStudentItemDto(s.Id, s.FullName))
                        .ToList()
                });
        }


        // One query for a whole sheet: contacts with their students and tags (tracked, used for de-duplication).
        public async Task<List<Contact>> GetMatchingAsync(IReadOnlyCollection<string> phones, IReadOnlyCollection<string> names, CancellationToken ct = default)
        {
            var phoneList = phones.ToList();
            var nameList = names.ToList();

            return await db.Contacts
                .Include(c => c.ContactTags)
                .Include(c => c.Students)
                    .ThenInclude(s => s.StudentTags)
                .Where(c => phoneList.Contains(c.PhoneNumber)
                    || (c.FullName != null && nameList.Contains(c.FullName)))
                .OrderBy(c => c.Id)
                .ToListAsync(ct);
        }

        public void Add(Contact contact)
        {
            db.Contacts.Add(contact);
        }

        public async Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default)
        {
            return await db.Contacts
                .AnyAsync(c => c.Id == id, cancellationToken);
        }

        public Task<Contact?> GetByIdAsync(Guid id, CancellationToken ct) =>
          db.Contacts
           .Include(c => c.ContactTags)
           .FirstOrDefaultAsync(c => c.Id == id, ct);

        public Task<bool> PhoneExistsAsync(Guid id, string phoneNumber, CancellationToken ct) =>
            db.Contacts.AnyAsync(c => c.PhoneNumber == phoneNumber && c.Id != id, ct);

        public async Task<ContactDetailDto?> GetDetailAsync(GetContactQuery query, CancellationToken ct)
        {
            if (!query.ContactId.HasValue && !query.StudentId.HasValue)
                return null;

            var sections = query.Sections;
            var studentId = query.StudentId ?? Guid.Empty;

            bool includeContactMainInfo = sections.Contains(UnifiedProfileSection.ContactMainInfo);
            bool includeContactSalesOverview = sections.Contains(UnifiedProfileSection.ContactSalesOverview);

            bool includeContactCustomerServiceOverview = sections.Contains(UnifiedProfileSection.ContactCustomerServiceOverview);
            bool includeContactNotes = sections.Contains(UnifiedProfileSection.ContactNotes);
            bool includeContactTags = sections.Contains(UnifiedProfileSection.ContactTags);
            bool includeContactStudents = sections.Contains(UnifiedProfileSection.ContactStudents);
            bool includeContactCustomerService = sections.Contains(UnifiedProfileSection.ContactCustomerService);
            bool includeContactTasks = sections.Contains(UnifiedProfileSection.ContactTasks);

            bool includeStudentTags = sections.Contains(UnifiedProfileSection.StudentTags);
            bool includeStudentLeads = sections.Contains(UnifiedProfileSection.StudentCampaignLeads);
            bool includeStudentEnrollments = sections.Contains(UnifiedProfileSection.StudentEnrollments);
            bool includeStudentPayments = sections.Contains(UnifiedProfileSection.StudentPayments);

            bool hasContactSection =
                includeContactMainInfo ||
                includeContactSalesOverview ||
                includeContactCustomerServiceOverview ||
                includeContactNotes ||
                includeContactTags ||
                includeContactStudents ||
                includeContactCustomerService ||
                includeContactTasks;

            var now = DateTime.UtcNow;

            var contactsQuery = db.Contacts.AsNoTracking();

            if (query.ContactId.HasValue)
            {
                contactsQuery = contactsQuery.Where(c => c.Id == query.ContactId.Value);
            }
            else if (query.StudentId.HasValue)
            {
                contactsQuery = contactsQuery.Where(c => c.Students.Any(s => s.Id == query.StudentId.Value));
            }

            var result = await contactsQuery
                .AsSingleQuery()
                .Select(c => new
                {
                    ContactEntity = c,

                    TargetStudent = c.Students.FirstOrDefault(s => s.Id == studentId),

                    ContactTasks = db.Tasks
                        .Where(t => includeContactTasks
                            && t.TaskType != TaskType.Issue
                            && t.SubTasks.Any(sub => sub.StudentTasks.Any(st => st.Student.ContactId == c.Id)))
                        .Select(t => new
                        {
                            t.Id,
                            t.Title,
                            t.TaskType,
                            t.TaskStatus
                        })
                        .ToList(),

                    CampaignLeads = c.Students
                        .Where(s => includeStudentLeads && s.Id == studentId)
                        .SelectMany(s => s.CampaignLeads)
                        .Select(cl => new
                        {
                            cl.Id,
                            CampaignTitle = cl.Campaign.Title,
                            cl.Status
                        })
                        .ToList()
                })
                .Select(x => new
                {
                    x.ContactTasks,
                    x.CampaignLeads,

                    Contact = hasContactSection
                        ? new ContactSectionDto
                        {
                            MainInfo = includeContactMainInfo
                                ? new ContactMainInfoDto(
                                    x.ContactEntity.Id,
                                    x.ContactEntity.FullName!,
                                    x.ContactEntity.PhoneNumber,
                                    x.ContactEntity.CreatedByUser.FullName)
                                : null,

                            Notes = includeContactNotes
                                ? x.ContactEntity.Notes
                                    .Select(n => new ContactNoteDto(
                                        n.Id,
                                        n.Text,
                                        n.Source,
                                        n.CreatedByUser.FullName))
                                    .ToList()
                                : null,

                            Tags = includeContactTags
                                ? x.ContactEntity.ContactTags
                                    .Select(ct => new TagLookupDto(
                                        ct.Tag.Id,
                                        ct.Tag.Name))
                                    .ToList()
                                : null,

                            Students = includeContactStudents
                                ? x.ContactEntity.Students
                                    .Select(st => new ContactStudentItemDto(
                                        st.Id,
                                        st.FullName!))
                                    .ToList()
                                : null,

                            CustomerService = includeContactCustomerService
                                ? db.Tasks
                                    .Where(t => t.Issue != null
                                        && (t.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)
                                            || t.SubTasks.Any(sub => sub.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id))))
                                    .Select(t => new ContactCustomerServiceDto(
                                        t.Issue!.Id,
                                        t.Issue.Title))
                                    .ToList()
                                : null,

                            Overview = (includeContactSalesOverview || includeContactCustomerServiceOverview)
                                ? new ContactOverviewDto
                                {
                                    Sales = includeContactSalesOverview ? new ContactSalesOverviewDto
                                    {
                                        StudentsCount = x.ContactEntity.Students.Count(),

                                        EnrolledStudentsCount = x.ContactEntity.Students
                                            .Count(s => s.Enrollments.Any()),

                                        CampaignLeadsCount = x.ContactEntity.Students
                                            .SelectMany(s => s.CampaignLeads)
                                            .Count(),

                                        EnrollmentsCount = x.ContactEntity.Students
                                            .SelectMany(s => s.Enrollments)
                                            .Count(),

                                        PaymentsCount = x.ContactEntity.Students
                                            .SelectMany(s => s.Enrollments)
                                            .SelectMany(e => e.Payments)
                                            .Count(),

                                        TotalPaidAmount = x.ContactEntity.Students
                                            .SelectMany(s => s.Enrollments)
                                            .SelectMany(e => e.Payments)
                                            .Sum(p => (decimal?)p.AmountPaid) ?? 0,

                                        TasksCount = db.Tasks.Count(t => t.TaskType != TaskType.Issue &&
                                            t.StudentTasks.Any(
                                                st => st.Student.ContactId == x.ContactEntity.Id)),

                                        CompletedTasksCount = db.Tasks.Count(t => t.TaskType != TaskType.Issue &&
                                            t.StudentTasks.Any(
                                                st => st.Student.ContactId == x.ContactEntity.Id)
                                            && t.TaskStatus == TaskStatus.Completed),

                                        PendingTasksCount = db.Tasks.Count(t => t.TaskType != TaskType.Issue &&
                                            t.StudentTasks.Any(
                                                st => st.Student.ContactId == x.ContactEntity.Id)
                                            && t.TaskStatus == TaskStatus.Pending),

                                        InProgressTasksCount = db.Tasks.Count(t => t.TaskType != TaskType.Issue &&
                                            t.StudentTasks.Any(
                                                st => st.Student.ContactId == x.ContactEntity.Id)
                                            && t.TaskStatus == TaskStatus.InProgress),

                                        OverdueTasksCount = db.Tasks.Count(t => t.TaskType != TaskType.Issue &&
                                            t.StudentTasks.Any(
                                                st => st.Student.ContactId == x.ContactEntity.Id)
                                            && t.EndTime < now
                                            && t.TaskStatus != TaskStatus.Completed
                                            && t.TaskStatus != TaskStatus.Cancelled)
                                    } : null,

                                    CustomerService = includeContactCustomerServiceOverview ? new ContactCustomerServiceOverviewDto
                                    {
                                        IssuesCount = db.Tasks.Count(t => t.Issue != null
                                            && (t.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)
                                                || t.SubTasks.Any(sub => sub.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)))),

                                        OpenIssuesCount = db.Tasks.Count(t => t.Issue != null
                                            && (t.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)
                                                || t.SubTasks.Any(sub => sub.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)))
                                            && t.Issue.IssueStatus == IssueStatus.Open),

                                        InProgressIssuesCount = db.Tasks.Count(t => t.Issue != null
                                            && (t.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)
                                                || t.SubTasks.Any(sub => sub.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)))
                                            && t.Issue.IssueStatus == IssueStatus.InProgress),

                                        ResolvedIssuesCount = db.Tasks.Count(t => t.Issue != null
                                            && (t.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)
                                                || t.SubTasks.Any(sub => sub.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)))
                                            && t.Issue.IssueStatus == IssueStatus.Resolved),

                                        ClosedIssuesCount = db.Tasks.Count(t => t.Issue != null
                                            && (t.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)
                                                || t.SubTasks.Any(sub => sub.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)))
                                            && t.Issue.IssueStatus == IssueStatus.Closed),

                                        CustomerServiceManagerEscalationsCount = db.Tasks.Count(t => t.Issue != null
                                            && (t.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)
                                                || t.SubTasks.Any(sub => sub.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)))
                                            && t.Issue.EscalationLevel == IssueEscalationLevel.CustomerServiceManager),

                                        AdministrationEscalationsCount = db.Tasks.Count(t => t.Issue != null
                                            && (t.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)
                                                || t.SubTasks.Any(sub => sub.StudentTasks.Any(st => st.Student.ContactId == x.ContactEntity.Id)))
                                            && t.Issue.EscalationLevel == IssueEscalationLevel.Administration)
                                    } : null
                                }
                                : null
                        }
                        : null,

                    Student = x.TargetStudent != null
                        ? new StudentSectionDto
                        {
                            MainInfo = new StudentDto(
                                x.TargetStudent.Id,
                                x.TargetStudent.FullName!,
                                x.TargetStudent.CreatedByUser != null
                                    ? x.TargetStudent.CreatedByUser.FullName
                                    : null),

                            Tags = includeStudentTags
                                ? x.TargetStudent.StudentTags
                                    .Select(st => new TagLookupDto(
                                        st.Tag.Id,
                                        st.Tag.Name))
                                    .ToList()
                                : null,

                            Enrollments = (includeStudentEnrollments || includeStudentPayments)
                                ? x.TargetStudent.Enrollments
                                    .Select(e => new StudentEnrollmentDto(
                                        e.Id,
                                        e.CourseId,
                                        e.Course.Name,

                                        includeStudentPayments
                                            ? e.Payments
                                                .Select(p => new StudentPaymentDto(
                                                    p.Id,
                                                    p.AmountPaid,
                                                    p.CreatedByUser.FullName,
                                                    p.ReceiptUrl ?? string.Empty))
                                                .ToList()
                                            : null,

                                        includeStudentPayments ? e.TotalPayment : null,
                                        e.CreatedByUser.FullName))
                                    .ToList()
                                : null
                        }
                        : null
                })
                .FirstOrDefaultAsync(ct);

            if (result == null)
                return null;

            
            if (result.Contact != null)
            {
                if (includeContactTasks)
                {
                    result.Contact.Tasks = result.ContactTasks
                        .Select(t => new ContactTaskItemDto(
                            t.Id,
                            t.Title,
                            t.TaskType.ToTaskTypeString(),
                            t.TaskStatus.ToTaskStatusString()))
                        .ToList();
                }
            }

            if (result.Student != null && includeStudentLeads)
            {
                result.Student.CampaignLeads = result.CampaignLeads
                    .Select(cl => new StudentCampaignLeadDto(
                        cl.Id,
                        cl.CampaignTitle,
                        cl.Status.ToLeadStatusString()))
                    .ToList();
            }

            return new ContactDetailDto
            {
                Contact = result.Contact,
                Student = result.Student
            };
        }

    }
}