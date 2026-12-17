using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Domain.Entities.Users;

namespace CRM.AlMohtaref.Application.Interfaces.Services
{
    public interface ICurrentUserService
    {
        Guid? UserId { get; }

        string? Email { get; }

        bool IsAuthenticated { get; }

        List<UserPermission>? Permissions { get; }

        bool IsSystem { get; }


        bool IsDepartmentManager(string? department);

        bool IsDepartmentMember(string departmentName);

        bool IsManagerInAnyDepartment(IEnumerable<PermissionDto>? permissions);

        bool IsAdministrationManager();

        IDisposable BeginSystemScope();
    }
}
