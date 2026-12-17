using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;
using Microsoft.AspNetCore.Http;
using System.Security.Claims;

namespace CRM.AlMohtaref.Infrastructure.Services.ExternalServices
{
    public class CurrentUserService : ICurrentUserService
    {
        private readonly IHttpContextAccessor _httpContextAccessor;
        private static readonly AsyncLocal<bool> _isSystem = new();

        public CurrentUserService(IHttpContextAccessor httpContextAccessor)
            => _httpContextAccessor = httpContextAccessor;

        private ClaimsPrincipal? User => _httpContextAccessor.HttpContext?.User;

        public Guid? UserId => IsSystem
            ? null
            : Guid.TryParse(User?.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

        public string? Email => IsSystem ? null : User?.FindFirstValue(ClaimTypes.Email);

        public bool IsAuthenticated => IsSystem || (User?.Identity?.IsAuthenticated ?? false);

        public bool IsSystem => _isSystem.Value;

        public List<UserPermission>? Permissions
        {
            get
            {
                if (IsSystem)
                    return [];

                return User?.FindAll("permission").Select(p => p.Value.Split(':'))
                         .Where(parts => parts.Length == 2)
                         .Select(parts => new UserPermission(parts[0], parts[1]))
                         .ToList();
            }
        }

        public bool IsDepartmentManager(string? department)
        {
            if (IsSystem)
                return true;

            if (string.IsNullOrWhiteSpace(department) || Permissions is null)
                return false;

            return Permissions.Any(p =>
                p.Department.Name == department &&
                p.Role == Role.Manager
            );
        }

        public bool IsDepartmentMember(string departmentName)
        {
            if (IsSystem)
                return true;

            if (string.IsNullOrWhiteSpace(departmentName) || Permissions is null)
                return false;

            return Permissions.Any(p =>
                p.Department.Name == departmentName
            );
        }

        public bool IsManagerInAnyDepartment(IEnumerable<PermissionDto>? permissions)
        {
            if (IsSystem)
                return true;

            if (Permissions is null || permissions is null)
                return false;

            var targetDepartments = permissions
                .Select(pr => pr.DepartmentName)
                .Where(name => !string.IsNullOrEmpty(name))
                .ToHashSet();

            if (targetDepartments.Count == 0)
                return false;

            return Permissions.Any(p =>
                p.Department?.Name != null &&
                targetDepartments.Contains(p.Department.Name) &&
                p.Role == Role.Manager);
        }

        public bool IsAdministrationManager()
        {
            if (IsSystem)
                return true;

            if (Permissions is null)
                return false;

            return Permissions.Any(p =>
                p.Department?.Name == "الإدارة" &&
                p.Role == Role.Manager);
        }

        public IDisposable BeginSystemScope()
        {
            var previousValue = _isSystem.Value;
            _isSystem.Value = true;
            return new SystemScope(() => _isSystem.Value = previousValue);
        }

        private sealed class SystemScope(Action onDispose) : IDisposable
        {
            public void Dispose() => onDispose();
        }
    }
}
