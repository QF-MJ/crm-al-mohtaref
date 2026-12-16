using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;
namespace CRM.AlMohtaref.Application.Features.Tags.AddTag;

[AuthorizePermissions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]

public record AddTagCommand(string Name) : IRequest<Guid>;
