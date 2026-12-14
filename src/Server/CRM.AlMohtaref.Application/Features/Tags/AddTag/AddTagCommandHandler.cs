using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Tags.AddTag;

public class AddTagCommandHandler(ITagRepository tagRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<AddTagCommand, Guid>
{
    public async Task<Guid> Handle(AddTagCommand request, CancellationToken ct)
    {
        if(await tagRepository.ExistsAsync(request.Name, ct))
        {
            throw new ConflictException("");
        }

        var tag = new Tag(Guid.NewGuid(), request.Name);

        tagRepository.Add(tag);
        await unitOfWork.SaveChangesAsync(ct);

        return tag.Id;
    }
}
