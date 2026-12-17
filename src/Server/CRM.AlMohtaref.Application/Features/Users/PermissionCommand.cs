using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Features.Users;

public record PermissionCommand(Role Role, Guid DepartmentId);
        