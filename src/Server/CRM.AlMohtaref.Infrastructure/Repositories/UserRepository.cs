using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Features.Users;
using CRM.AlMohtaref.Infrastructure.Data;
using CRM.AlMohtaref.Domain.Entities.Users;
using Microsoft.EntityFrameworkCore;
using CRM.AlMohtaref.Domain.Extensions;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Features.Users.GetUsers;
using CRM.AlMohtaref.Application.Features.Users.Dtos;
using CRM.AlMohtaref.Infrastructure.Services.ExternalServices;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public sealed class UserRepository(AppDbContext db) 
    : IUserRepository
{
    public void Add(User user)
    {
        db.Users.Add(user);
    }

    public async Task<bool> ExistsAsync(Guid userId, string email, string accountName, CancellationToken ct)
    {
        return await db.Users.AnyAsync(u => u.Id != userId
                                && (u.Email == email || u.AccountName == accountName));
    }

    public async Task<bool> AllExistAsync(IReadOnlyCollection<Guid> userIds, CancellationToken ct = default)
    {
        var distinctIds = userIds.Distinct().ToList();

        var existingCount = await db.Users.CountAsync(u => distinctIds.Contains(u.Id), ct);

        return existingCount == distinctIds.Count;
    }

    public async Task<bool> ExistsAsync(Guid userId, CancellationToken ct)
    {
        return await db.Users.AnyAsync(u => u.Id == userId, ct);
    }

    public async Task<User?> GetByAccountNameAsync(string accountName, CancellationToken ct = default)
    {
        return await db.Users
            .Include(u => u.UserPermissions)
                .ThenInclude(p => p.Department) 
            .FirstOrDefaultAsync(u => u.AccountName == accountName, ct);
    }

    public async Task<User?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        return await db.Users
            .Include( u => u.UserPermissions )
                .ThenInclude(p => p.Department)
            .FirstOrDefaultAsync(u => u.Id == id, ct);
    }

    public async Task<UserDetailDto?> GetDetailAsync(Guid id, CancellationToken ct = default)
    {
        return await db.Users.AsNoTracking()
            .Where(u => u.Id == id)
            .Select(u => new UserDetailDto
            {
                Id = u.Id,
                AccountName = u.AccountName,
                FullName = u.FullName,
                Email = u.Email,
                IsActive = u.IsActive,
                Permissions = u.UserPermissions
                    .Select(up => new PermissionDto
                    {
                        Id = up.Id,
                        DepartmentName = up.Department.Name,
                        RoleName = up.Role.ToArabicName()
                    })
                    .ToList()
            })
            .FirstOrDefaultAsync(ct);
    }

    public async Task<bool> IsManagerOfUserAsync(Guid userId, IEnumerable<UserPermission> permissions, CancellationToken ct = default)
    {
        var managedDepartmentNames = permissions
            .Where(p => p.Role == Role.Manager)
            .Select(p => p.Department.Name)
            .Distinct()
            .ToList();

        if (managedDepartmentNames.Count == 0)
            return false;

        return await db.Users
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .AnyAsync(u => u.UserPermissions.Any(up =>
                managedDepartmentNames.Contains(up.Department.Name)), ct);
    }


    public async Task<UsersPageDto> SearchAsync(GetUsersQuery query, CancellationToken ct = default)
    {

        var rows = await db.Users.AsNoTracking()
            .Where(u => 
                (query.IsActive == null || u.IsActive == query.IsActive)
                && (string.IsNullOrEmpty(query.Name) || u.FullName.Contains(query.Name))
                && (string.IsNullOrEmpty(query.AccountName) || u.AccountName.Contains(query.AccountName))
                && (string.IsNullOrEmpty(query.Email) || u.Email.Contains(query.Email))
                    && ((query.Role == null && query.DepartmentId == null) 
                    || u.UserPermissions.Any(p => (query.Role == null || p.Role == query.Role) 
                    && (query.DepartmentId == null || p.DepartmentId == query.DepartmentId)))
            )
            .OrderBy(u => u.Id) 
            .Skip((query.PageNumber - 1) * PaginationSettings.PageSize)
            .Take(PaginationSettings.PageSize + 1)
            .Select(u => new UserListItemDto
            {
                Id = u.Id,
                AccountName = u.AccountName,
                FullName = u.FullName,
                Email = u.Email,
                IsActive = u.IsActive
            })
            .ToListAsync(ct);

        var hasNext = rows.Count > PaginationSettings.PageSize;
        if (hasNext)
        {
            rows.RemoveAt(rows.Count - 1);
        }

        return new UsersPageDto
        {
            Items = rows,
            Page = new PageDto
            (
                query.PageNumber,
                hasNext
            )
        };
    }

}
