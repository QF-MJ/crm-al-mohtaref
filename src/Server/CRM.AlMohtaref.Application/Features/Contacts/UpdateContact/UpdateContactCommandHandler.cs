using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Contacts.UpdateContact;

public sealed class UpdateContactCommandHandler(
    IContactRepository contactRepository,
    IUnitOfWork unitOfWork,
    ITagRepository tagRepository)
    : IRequestHandler<UpdateContactCommand>
{
    public async Task Handle(UpdateContactCommand request, CancellationToken ct)
    {
        var contact = await contactRepository.GetByIdAsync(request.Id, ct);

        if (contact is null)
            throw new NotFoundException($"جهة الاتصال غير موجودة");

        if (await contactRepository.PhoneExistsAsync(request.Id, request.PhoneNumber, ct))
            throw new ConflictException("رقم الهاتف مستخدم مسبقاً");

        if (!await tagRepository.AllExistAsync(request.TagIds, ct))
            throw new NotFoundException("واحد أو أكثر من التاغز غير موجود");

        contact.UpdateProfile(request.FullName, request.PhoneNumber);

        contact.SynchronizeTags(request.TagIds ?? new List<Guid>());

        await unitOfWork.SaveChangesAsync(ct);
    }
}