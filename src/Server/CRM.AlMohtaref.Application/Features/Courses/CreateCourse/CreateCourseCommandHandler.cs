
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Domain.Entities.Students;
using MediatR;
using CRM.AlMohtaref.Application.Interfaces.Common;

namespace CRM.AlMohtaref.Application.Features.Courses.CreateCourse
{
    public class CreateCourseCommandHandler(ICourseRepository courseRepository, IUnitOfWork unitOfWork) : IRequestHandler<CreateCourseCommand , Guid>
    {
        public async Task<Guid> Handle(CreateCourseCommand request, CancellationToken cancellationToken)
        {
            if (await courseRepository.IsExistAsync(request.Name, request.campaignId, cancellationToken))
            {
                throw new ConflictException("الكورس موجود مسبقا");
            }

            var course = new Course(
                Guid.NewGuid(),
                request.Name,
                request.StartTime,
                request.EndTime,
                request.Fees,
                request.TrackId,
                request.MaxCapacity,
                request.campaignId,
                request.Days,
                request.WhatsappGroupLink
            );

            await courseRepository.Add(course, cancellationToken);

            await unitOfWork.SaveChangesAsync(cancellationToken);

            return course.Id;
        }
    }
}
