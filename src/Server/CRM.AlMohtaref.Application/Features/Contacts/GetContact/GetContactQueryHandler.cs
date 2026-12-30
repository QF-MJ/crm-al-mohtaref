using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Contacts.GetContact;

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
            var entityId = request.ContactId ?? request.StudentId;

            throw new NotFoundException($"الطالب أو جهة الاتصال بالمعرف {entityId} غير موجودة");
        }

        return contact;
    }

    public Task<bool> IsOwnerAsync(List<UnifiedProfileSection> sections, CancellationToken ct)
    {
        if (currentUser.IsAdministrationManager())
            return Task.FromResult(true);

        foreach (var section in sections)
        {
            bool allowed = section switch
            {
                UnifiedProfileSection.ContactMainInfo or
                UnifiedProfileSection.ContactStudents => true,

                UnifiedProfileSection.ContactCustomerServiceOverview =>
                    currentUser.IsDepartmentManager("خدمة العملاء"),

                UnifiedProfileSection.ContactSalesOverview =>
                    currentUser.IsDepartmentManager("المبيعات"),

                UnifiedProfileSection.ContactNotes =>
                    currentUser.IsDepartmentMember("المبيعات") ||
                    currentUser.IsDepartmentMember("خدمة العملاء") ||
                    currentUser.IsDepartmentMember("التوجيه الأكاديمي"),

                UnifiedProfileSection.ContactTags or
                UnifiedProfileSection.StudentTags =>
                    currentUser.IsDepartmentMember("المبيعات") ||
                    currentUser.IsDepartmentMember("التوجيه الأكاديمي"),

                UnifiedProfileSection.StudentCampaignLeads or
                UnifiedProfileSection.StudentPayments or
                UnifiedProfileSection.ContactTasks =>
                    currentUser.IsDepartmentMember("المبيعات"),

                UnifiedProfileSection.ContactCustomerService =>
                    currentUser.IsDepartmentMember("خدمة العملاء"),

                UnifiedProfileSection.StudentEnrollments =>
                    currentUser.IsDepartmentMember("المبيعات") ||
                    currentUser.IsDepartmentMember("خدمة العملاء") ||
                    currentUser.IsDepartmentMember("التوجيه الأكاديمي"),

                _ => false
            };

            if (!allowed)
                return Task.FromResult(false);
        }

        return Task.FromResult(true);
    }
}
