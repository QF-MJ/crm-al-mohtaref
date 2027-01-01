using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Students.UpdateStudent;

public sealed class UpdateStudentCommandHandler(IStudentRepository studentRepository, IUnitOfWork unitOfWork, ITagRepository tagRepository)
    : IRequestHandler<UpdateStudentCommand>
{
    public async Task Handle(UpdateStudentCommand request, CancellationToken ct)
    {
        var student = await studentRepository.GetByIdAsync(request.Id, ct);

        if (student is null)
            throw new NotFoundException($"الطالب غير موجود");

        if (request.TagIds is { Count: > 0 } && !await tagRepository.AllExistAsync(request.TagIds, ct))
            throw new NotFoundException("واحد أو أكثر من التاغات غير موجود");

        student.UpdateProfile(request.FullName);
        student.SynchronizeTags(request.TagIds ?? new List<Guid>());

        await unitOfWork.SaveChangesAsync(ct);
    }
}
