using CRM.AlMohtaref.Application.Common.Dtos;


namespace CRM.AlMohtaref.Application.Features.Auth.Dtos
{
    public record LoginDto(
         string Token,
         string? RefreshToken,
         DateTime ExpiresIn,
         Guid UserId,
         string FullName,
         List<PermissionDto> Permissions
    );
}
