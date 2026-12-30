using CRM.AlMohtaref.Application.Features.Users.Dtos;
using CRM.AlMohtaref.Application.Features.Users.GetUsers;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Users;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface IUserRepository :
    IAddRepository<User>,
    IExistsRepository<User, Guid>,
    IGetByIdRepository<User, Guid>,
    IGetDetailRepository<UserDetailDto, Guid>,
    ISearchRepository<GetUsersQuery, UsersPageDto>
{
    Task<bool> ExistsAsync(Guid userId, string email, string accountName, CancellationToken ct = default);

    Task<User?> GetByAccountNameAsync(string accountName, CancellationToken ct = default);

    Task<bool> IsManagerOfUserAsync(Guid userId, IEnumerable<UserPermission> permissions, CancellationToken ct = default);

    Task<bool> AllExistAsync(IReadOnlyCollection<Guid> userIds, CancellationToken ct = default);
}
