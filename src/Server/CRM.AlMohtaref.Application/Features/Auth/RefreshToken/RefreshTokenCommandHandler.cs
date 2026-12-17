using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Auth.Dtos;
using CRM.AlMohtaref.Application.Features.Auth.Login;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Extensions;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Auth.RefreshToken
{
    public class RefreshTokenCommandHandler(IUserRepository userRepository, IUserRefreshTokenRepository refreshTokenRepository, ITokenService tokenRepository,
        IPasswordHasher passwordHasherRepository, IUnitOfWork unitOfWork)
        : IRequestHandler<RefreshTokenCommand, RefreshTokenDto>
    {
        public async Task<RefreshTokenDto> Handle(RefreshTokenCommand request, CancellationToken ct)
        {
            var refreshTokenRequest = request.RefreshToken.Split('.');
            var id = Guid.Parse(refreshTokenRequest[0]);
            string requestRefreshToken = refreshTokenRequest[1];

            UserRefreshToken? refreshToken = await refreshTokenRepository.GetByIdAsync(id, ct);

            if (refreshToken == null)
            {
                throw new UnauthorizedException("Refresh token not found");
            }

            bool isValid = passwordHasherRepository.VerifyPassword(requestRefreshToken, refreshToken.RefreshTokenHash!);

            if (!isValid)
            {
                throw new UnauthorizedException("Refresh token is not valid");
            }

            if (refreshToken.RefreshTokenRevokedAt != null)
            {
                await refreshTokenRepository.RevokeUserTokensAsync(refreshToken.UserId, ct);
                throw new UnauthorizedException("Refresh token revoked");
            }

            if (refreshToken.RefreshTokenExpiryTime < DateTime.UtcNow)
            {
                throw new UnauthorizedException("Refresh token expired");
            }

            User? user = await userRepository.GetByIdAsync(refreshToken.UserId, ct);

            if (user == null || !user.IsActive)
            {
                throw new UnauthorizedException("User account is not valid");
            }

            if (user.LockoutEnd != null && user.LockoutEnd >= DateTime.UtcNow)
            {
                throw new ForbiddenException($"الحساب مقفل حالياً. يرجى المحاولة مجدداً بعد: {user.LockoutEnd}");
            }

            refreshToken.RevokeToken(DateTime.UtcNow);

            string token = await tokenRepository.GenerateAccessToken(user);

            List<PermissionDto> permissions = user.UserPermissions
                .Select(p => new PermissionDto
                {
                    Id = p.Id,
                    RoleName = p.Role.ToRoleString(),
                    DepartmentName = p.Department.Name
                })
                .ToList();

            var newRefreshToken = tokenRepository.GenerateRefreshToken();

            var refreshTokenHash = passwordHasherRepository.HashPassword(newRefreshToken);
            Guid refreshId = Guid.NewGuid();
            newRefreshToken = $"{refreshId}.{newRefreshToken}";
            var refreshTokenExpiredAt = DateTime.UtcNow.AddDays(7);

            refreshTokenRepository.Add(new UserRefreshToken(
                refreshId,
                user.Id,
                refreshTokenHash,
                refreshTokenExpiredAt,
                null));

            await unitOfWork.SaveChangesAsync(ct);

            return new RefreshTokenDto
            (
                token,
                newRefreshToken,
                tokenRepository.GetExpireAt(),
                user.Id,
                user.FullName ?? string.Empty,
                permissions
            );
        }
    }
}
