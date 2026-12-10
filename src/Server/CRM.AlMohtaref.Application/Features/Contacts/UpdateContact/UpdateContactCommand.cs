using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;

[AuthorizePermisions(Role = Role.Manager, Department = "الإدارة")]
public sealed record UpdateContactCommand(
    Guid Id,
    string FullName,
    string PhoneNumber,
    List<Guid>? TagIds) : IRequest;