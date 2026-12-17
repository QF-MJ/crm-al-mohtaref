using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Common.Queries;
using CRM.AlMohtaref.Application.Features.Users.Dtos;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Users.GetUsers;

[AuthorizePermissions(Role = Domain.Enums.Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Domain.Enums.Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Domain.Enums.Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Domain.Enums.Role.Manager, Department = "التوجيه الأكاديمي")]
[AuthorizePermissions(Role = Domain.Enums.Role.Manager, Department = "خدمة العملاء")]

public sealed record GetUsersQuery(
    int PageNumber = 1,
    string? Name = null,
    string? AccountName = null,
    string? Email = null,
    bool? IsActive = null,
    Role? Role = null,
    Guid? DepartmentId = null) : PagedQuery(PageNumber), IRequest<UsersPageDto>;
