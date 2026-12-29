
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Features.Lookups.GetUsers;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetCourses
{
    public class GetCoursesQueryHandler(ILookupRepository lookupRepository) : IRequestHandler<GetCoursesQuery, IEnumerable<LookupCourseDto>>
    {
        public Task<IEnumerable<LookupCourseDto>> Handle(GetCoursesQuery request, CancellationToken cancellationToken)
        {
            return lookupRepository.GetCoursesByCampaignIdAsync(request.CampaignId, cancellationToken);
        }
    }
}
