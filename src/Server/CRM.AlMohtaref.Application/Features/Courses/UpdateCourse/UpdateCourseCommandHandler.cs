
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Entities.Students;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Courses.UpdateCourse
{
    public class UpdateCourseCommandHandler(ICourseRepository courseRepository , IUnitOfWork unitOfWork) : IRequestHandler<UpdateCourseCommand>
    {
        public async Task Handle(UpdateCourseCommand request, CancellationToken cancellationToken)
        {
            Course course = await courseRepository.GetById(request.Id, cancellationToken);

            if(course == null)
            {
                throw new NotFoundException($"هذا الكورس غير موجود");
            }

            course.UpdateDetails(request.Name, request.StartTime, request.EndTime, request.Fees, request.TrackId, request.MaxCapacity, request.CampaignId, request.Days, request.WhatsappGroupLink);

            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
