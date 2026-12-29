
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Enrolment.CreateEnrolment
{
    public class CreateEnrolmentCommandHandler(IEnrolmentRepository enrolmentRepository) : IRequestHandler<CreateEnrolmentCommand>
    {
        public async Task Handle(CreateEnrolmentCommand request, CancellationToken cancellationToken)
        {
            if (await enrolmentRepository.IsExistAsync(request.StudentId, request.CourseId))
            {
                throw new ConflictException("تم تسجيل هذا الطالب في هذا الكورس مسبقا");
            }

            
        }
    }
}
