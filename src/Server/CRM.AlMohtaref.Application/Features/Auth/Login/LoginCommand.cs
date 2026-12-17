using CRM.AlMohtaref.Application.Features.Auth.Dtos;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Auth.Login;

public record LoginCommand(
    string AccountName,
    string Password
) : IRequest<LoginDto>;
