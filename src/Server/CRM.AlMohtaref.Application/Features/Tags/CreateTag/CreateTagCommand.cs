using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;
namespace CRM.AlMohtaref.Application.Features.Tags.AddTag;

[AuthorizePermissions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]

public record CreateTagCommand(string Name) : IRequest<Guid>;
