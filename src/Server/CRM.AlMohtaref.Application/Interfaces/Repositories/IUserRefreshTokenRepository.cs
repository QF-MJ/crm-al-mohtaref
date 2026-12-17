using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Users;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface IUserRefreshTokenRepository :
    IAddRepository<UserRefreshToken>,
    IGetByIdRepository<UserRefreshToken, Guid>
{
    Task RevokeUserTokensAsync(Guid userId, CancellationToken ct = default);
}
