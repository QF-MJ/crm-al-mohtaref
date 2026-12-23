using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Contacts.GetContacts
{
    public class GetContactsQueryHandler(IContactRepository contact, ICurrentUserService currentUser) 
        : IOwnershipChecker<GetContactsQuery>, IRequestHandler<GetContactsQuery, ContactsPageDto>
    {
        public async Task<ContactsPageDto> Handle(GetContactsQuery request, CancellationToken cancellationToken)
        {
            if (!await IsOwnerAsync(request, cancellationToken))
            {
                throw new ForbiddenException("ليس لديك صلاحية استخدام هذه الفلاتر للبحث في العملاء");
            }

            return await contact.SearchAsync(request, cancellationToken);
        }

        public Task<bool> IsOwnerAsync(GetContactsQuery resource, CancellationToken ct = default)
        {
            var hasFullAccess =
                currentUser.IsAdministrationManager() ||
                currentUser.IsDepartmentManager("المبيعات");

            if (hasFullAccess)
                return Task.FromResult(true);

            if (currentUser.IsDepartmentMember("خدمة العملاء"))
            {
                var hasUnauthorizedFilters =
                    resource.CampaignId is not null ||
                    resource.TrackId is not null ||
                    resource.LeadStatus is not null ||
                    (resource.TagIds is not null && resource.TagIds.Count > 0);

                return Task.FromResult(!hasUnauthorizedFilters);
            }

            return Task.FromResult(false);
        }

    }
}
