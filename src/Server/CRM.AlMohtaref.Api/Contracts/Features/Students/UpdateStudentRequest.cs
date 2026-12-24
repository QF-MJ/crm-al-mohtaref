using CRM.AlMohtaref.Application.Features.Students.UpdateStudent;

namespace CRM.AlMohtaref.Api.Contracts.Features.Students;

public sealed record UpdateStudentRequest(string FullName, List<Guid>? TagIds)
{
    public UpdateStudentCommand ToCommand(Guid studentId) => new(studentId, FullName, TagIds);
}
