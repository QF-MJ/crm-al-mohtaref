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

        public async Task<ContactDetailDto?> GetDetailAsync(GetContactQuery query, CancellationToken ct)
        {
            var sections = query.Sections;

            bool includeContactMainInfo = sections.Contains(UnifiedProfileSection.ContactMainInfo);
            bool includeContactNotes = sections.Contains(UnifiedProfileSection.ContactNotes);
            bool includeContactTags = sections.Contains(UnifiedProfileSection.ContactTags);
            bool includeContactStudents = sections.Contains(UnifiedProfileSection.ContactStudents);

            bool includeStudentTags = sections.Contains(UnifiedProfileSection.StudentTags);
            bool includeStudentLeads = sections.Contains(UnifiedProfileSection.StudentCampaignLeads);
            bool includeStudentEnrollments = sections.Contains(UnifiedProfileSection.StudentEnrollments);
            bool includeStudentPayments = sections.Contains(UnifiedProfileSection.StudentPayments);

            bool hasContactSection = includeContactMainInfo || includeContactNotes || includeContactTags || includeContactStudents;

            var result = await db.Students
                .AsNoTracking()
                .Where(s => s.Id == query.StudentId)
                .Select(s => new ContactDetailDto
                {
                    Contact = hasContactSection
                        ? new ContactSectionDto
                        {
                            MainInfo = includeContactMainInfo
                                ? new ContactMainInfoDto(
                                    s.Contact.Id,
                                    s.Contact.FullName,
                                    s.Contact.PhoneNumber,
                                    s.Contact.CreatedByUser.FullName
                                )
                                : null,

                            Notes = includeContactNotes
                                ? s.Contact.Notes
                                    .Select(n => new ContactNoteDto(
                                        n.Id,
                                        n.Text,
                                        n.CreatedByUser.FullName
                                    ))
                                    .ToList()
                                : null,

                            Tags = includeContactTags
                                ? s.Contact.ContactTags
                                    .Select(ct => new TagLookupDto(
                                        ct.Tag.Id,
                                        ct.Tag.Name
                                    ))
                                    .ToList()
                                : null,

                            Students = includeContactStudents
                                ? s.Contact.Students
                                    .Select(st => new ContactStudentItemDto(
                                        st.Id,
                                        st.FullName
                                    ))
                                    .ToList()
                                : null
                        }
                        : null,

                    Student = new StudentSectionDto
                    {
                        MainInfo = new StudentDto(
                            s.Id,
                            s.FullName,
                            s.CreatedByUser != null ? s.CreatedByUser.FullName : null
                        ),

                        Tags = includeStudentTags
                            ? s.StudentTags
                                .Select(st => new TagLookupDto(
                                    st.Tag.Id,
                                    st.Tag.Name
                                ))
                                .ToList()
                            : null,

                        CampaignLeads = includeStudentLeads
                            ? s.CampaignLeads
                                .Select(cl => new StudentCampaignLeadDto(
                                    cl.Id,
                                    cl.Campaign.Title,
                                    cl.Status.ToLeadStatusString()
                                ))
                                .ToList()
                            : null,

                        Enrollments = (includeStudentEnrollments || includeStudentPayments)
                            ? s.Enrollments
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
                                                p.ReceiptUrl ?? string.Empty
                                            ))
                                            .ToList()
                                        : null,
                                    includeStudentPayments ? e.TotalPayment : null,
                                    e.CreatedByUser.FullName
                                ))
                                .ToList()
                            : null
                    }
                })
                .FirstOrDefaultAsync(ct);

            return result;
        }

        public Task<Contact?> GetByIdAsync(Guid id, CancellationToken ct) =>
          db.Contacts
           .Include(c => c.ContactTags)
           .FirstOrDefaultAsync(c => c.Id == id, ct);

        public Task<bool> PhoneExistsAsync(Guid id, string phoneNumber, CancellationToken ct) =>
            db.Contacts.AnyAsync(c => c.PhoneNumber == phoneNumber && c.Id != id, ct);

    }
}