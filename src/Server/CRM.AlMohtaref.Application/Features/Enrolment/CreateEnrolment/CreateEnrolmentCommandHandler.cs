
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Students;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Enrolment.CreateEnrolment
{
    public class CreateEnrolmentCommandHandler(IEnrollmentRepository enrolmentRepository, 
        ICurrentUserService currentUserService, 
        IUnitOfWork unitOfWork,
        ICampaignLeadRepository campaignLeadRepository) : IRequestHandler<CreateEnrolmentCommand , Guid>
    {
        public async Task<Guid> Handle(CreateEnrolmentCommand request, CancellationToken cancellationToken)
        {
            if (await enrolmentRepository.IsExistAsync(request.StudentId, request.CourseId))
            {
                throw new ConflictException("تم تسجيل هذا الطالب في هذا الكورس مسبقا");
            }

            if (!await enrolmentRepository.CheckCourseAsync(request.StudentId , request.CourseId))
            {
                throw new ConflictException("الحملة لا علاقة لها بهذا الكورس");
            }

            var enrollment = new Enrollment(Guid.NewGuid(), currentUserService.UserId!.Value, request.CourseId, request.StudentId, request.TotalPayment);

            await enrolmentRepository.Add(enrollment);

            await campaignLeadRepository.UpdateLeadsStatusAsync(request.StudentId , request.CourseId , Domain.Enums.LeadStatus.Confirmed , cancellationToken);

            await unitOfWork.SaveChangesAsync(cancellationToken);

            return enrollment.Id;
        }
    }
}
