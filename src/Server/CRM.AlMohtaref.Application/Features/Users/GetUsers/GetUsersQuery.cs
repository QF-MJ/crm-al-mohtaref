using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Common.Queries;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Users;

[AuthorizePermissions(Role = Domain.Entities.Users.Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Domain.Entities.Users.Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Domain.Entities.Users.Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Domain.Entities.Users.Role.Manager, Department = "التوجيه الأكاديمي")]
[AuthorizePermissions(Role = Domain.Entities.Users.Role.Manager, Department = "خدمة العملاء")]

public sealed record GetUsersQuery(
    int PageNumber = 1,
    string? Name = null,
    string? AccountName = null,
    string? Email = null,
    bool? IsActive = null,
    Role? Role = null,
    Guid? DepartmentId = null) : PagedQuery(PageNumber), IRequest<UsersPageDto>;
