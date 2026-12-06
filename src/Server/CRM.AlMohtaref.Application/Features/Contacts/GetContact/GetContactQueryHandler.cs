using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail;
using CRM.AlMohtaref.Application.Interfaces;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Contacts;

public sealed class GetContactQueryHandler(IContactRepository contactRepository, ICurrentUserService currentUser)
    : IOwnershipChecker<List<UnifiedProfileSection>>, IRequestHandler<GetContactQuery, ContactDetailDto>
{
    public async Task<ContactDetailDto> Handle(GetContactQuery request, CancellationToken ct)
    {
        if (!await IsOwnerAsync(request.Sections, ct))
        {
            throw new ForbiddenException("لا تملك صلاحيات لعرض أحد الأقسام المطلوبة");
        }

        var contact = await contactRepository.GetDetailAsync(request, ct);

        if (contact == null)
        {
            throw new NotFoundException($"الطالب أو جهة الاتصال بالمعرف {request.StudentId} غير موجودة");
        }

        return contact;
    }

    public Task<bool> IsOwnerAsync(List<UnifiedProfileSection> sections, CancellationToken ct)
    {
        // TODO: Must check if the user is specifically the Administration Manager (Role.Manager);
        // the helper method is in another branch and will be updated after merging.
        if (currentUser.HasDepartment("الإدارة"))
            return Task.FromResult(true);

        foreach (var section in sections)
        {
            bool allowed = section switch
            {
                UnifiedProfileSection.ContactMainInfo or
                UnifiedProfileSection.ContactStudents => true,

                UnifiedProfileSection.ContactNotes =>
                    currentUser.HasDepartment("المبيعات") ||
                    currentUser.HasDepartment("خدمة العملاء") ||
                    currentUser.HasDepartment("التوجيه الاكاديمي"),

                UnifiedProfileSection.ContactTags or
                UnifiedProfileSection.StudentTags =>
                    currentUser.HasDepartment("المبيعات") ||
                    currentUser.HasDepartment("التوجيه الاكاديمي"),

                UnifiedProfileSection.StudentCampaignLeads or
                UnifiedProfileSection.StudentPayments =>
                    currentUser.HasDepartment("المبيعات"),

                UnifiedProfileSection.StudentEnrollments =>
                    currentUser.HasDepartment("المبيعات") ||
                    currentUser.HasDepartment("خدمة العملاء") ||
                    currentUser.HasDepartment("التوجيه الاكاديمي"),

                _ => false
            };

            if (!allowed)
                return Task.FromResult(false);
        }

        return Task.FromResult(true);
    }
}
