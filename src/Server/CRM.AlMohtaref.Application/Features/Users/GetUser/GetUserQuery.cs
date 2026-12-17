using CRM.AlMohtaref.Application.Features.Users.Dtos;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Users.GetUser;


public sealed record GetUserQuery(Guid Id) : IRequest<UserDetailDto>;
