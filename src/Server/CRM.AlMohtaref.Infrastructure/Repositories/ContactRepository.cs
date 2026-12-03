using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Features.Contacts;
using CRM.AlMohtaref.Application.Features.Contacts.GetContacts;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Infrastructure.Data;
using CRM.AlMohtaref.Infrastructure.ExternalServices;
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
            bool hasStudentFilters = query.CampaignId != null
                || query.TrackId != null
                || query.LeadStatus != null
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
                    (query.CampaignId == null && query.TrackId == null && query.LeadStatus == null)
                    || s.CampaignLeads.Any(cl =>
                        (query.CampaignId == null || cl.Campaign.Id == query.CampaignId)
                        && (query.TrackId == null || cl.Campaign.TrackId == query.TrackId)
                        && (query.LeadStatus == null || cl.Status == query.LeadStatus))
                )
            );

            var items = await db.Contacts
                .AsNoTracking()
                .Where(c => (query.ContactName == null || c.FullName.Contains(query.ContactName))
                    && (query.PhoneNumber == null || c.PhoneNumber.Contains(query.PhoneNumber))
                    && (!hasStudentFilters || c.Students.AsQueryable().Any(studentFilter))
                )
                .OrderBy(c => c.Id)
                .Skip((query.PageNumber - 1) * PaginationSettings.PageSize)
                .Take(PaginationSettings.PageSize + 1)
                .Select(c => new ContactItemDto
                {
                    Id = c.Id,
                    Name = c.FullName,
                    Students = c.Students
                        .AsQueryable()
                        .Where(studentFilter)
                        .Select(s => new StudentDto(s.Id, s.FullName))
                        .ToList()
                })
                .ToListAsync(ct);

            PageDto page = new PageDto(query.PageNumber, false);

            if (items.Count > PaginationSettings.PageSize)
            {
                page.HasNextPage = true;
                items.RemoveAt(items.Count - 1);
            }

            return new ContactsPageDto(items, page);
        }
    }
}
