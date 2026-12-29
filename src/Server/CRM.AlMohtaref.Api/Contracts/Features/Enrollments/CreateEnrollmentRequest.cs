using CRM.AlMohtaref.Application.Features.Enrolment.CreateEnrolment;

namespace CRM.AlMohtaref.Api.Contracts.Features.Enrollments;

public sealed record CreateEnrollmentRequest(Guid courseId , Guid studentId , decimal payment)
{
    public CreateEnrolmentCommand ToCommand() => new(courseId , studentId , payment);
}
