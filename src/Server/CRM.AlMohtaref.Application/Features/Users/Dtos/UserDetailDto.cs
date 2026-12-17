using CRM.AlMohtaref.Application.Common.Dtos;

namespace CRM.AlMohtaref.Application.Features.Users.Dtos;

public sealed class UserDetailDto : UserListItemDto
{
    public List<PermissionDto> Permissions { get; set; } = new();
}
